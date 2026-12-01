import { Queue, Worker, type Job } from 'bullmq';
import type { PrismaClient } from '@prisma/client';
import { Logger } from './logger';
import { QUEUE_NAMES, createQueue } from './queues';
import { redisConnectionOptions } from './redis';
import { registerSchedules, MAINTENANCE_JOBS } from './scheduler';
import { createTransportRegistry, type TransportRegistry } from './transports';
import { processNotificationJob } from './jobs/notifications.job';
import {
  processAppointmentReminder,
  scheduleUpcomingReminders,
  sweepNoShows,
  type AppointmentJobDeps,
} from './jobs/appointments.job';
import { sweepSubscriptions, type SubscriptionJobDeps } from './jobs/subscriptions.job';
import type { WorkerConfig } from './env';

export interface WorkerApp {
  start: () => Promise<void>;
  stop: () => Promise<void>;
  /** Exposed for tests / one-off runs. */
  runMaintenanceOnce: (jobName: string) => Promise<void>;
}

export function createWorkerApp(config: WorkerConfig, prisma: PrismaClient): WorkerApp {
  const log = new Logger('worker');
  const connection = redisConnectionOptions(config.app.REDIS_URL);
  const transports: TransportRegistry = createTransportRegistry(config.app, log);

  function enqueueNotificationDelivery(notificationId: string): Promise<void> {
    const notificationsQueue = queues.find((q) => q.name === QUEUE_NAMES.notifications);
    if (!notificationsQueue) throw new Error('notifications queue not initialised');
    return notificationsQueue
      .add('deliver', { notificationId }, { jobId: `notification-${notificationId}` })
      .then(() => undefined);
  }

  const appointmentDeps: AppointmentJobDeps = {
    prisma,
    log: log.child('appointments'),
    enqueueNotificationDelivery,
    reminderLeadHours: config.reminderLeadHours,
    reminderChannel: config.reminderChannel,
    noShowGraceMinutes: config.noShowGraceMinutes,
  };
  const subscriptionDeps: SubscriptionJobDeps = {
    prisma,
    log: log.child('subscriptions'),
    trialNoticeDays: config.trialNoticeDays,
  };
  const notificationDeps = { prisma, transports, log: log.child('notifications') };

  let queues: Queue[] = [];
  let workers: Worker[] = [];

  async function enqueueReminderDelivery(reminderIds: string[]): Promise<void> {
    const appointmentsQueue = queues.find((q) => q.name === QUEUE_NAMES.appointments);
    if (!appointmentsQueue) return;
    for (const reminderId of reminderIds) {
      await appointmentsQueue.add(
        'deliver-reminder',
        { reminderId },
        { jobId: `reminder-${reminderId}`, attempts: 5, backoff: { type: 'exponential', delay: 5_000 } },
      );
    }
  }

  async function runMaintenance(jobName: string): Promise<void> {
    switch (jobName) {
      case MAINTENANCE_JOBS.appointmentReminders: {
        const reminderIds = await scheduleUpcomingReminders(appointmentDeps);
        await enqueueReminderDelivery(reminderIds);
        return;
      }
      case MAINTENANCE_JOBS.appointmentNoShow:
        await sweepNoShows(appointmentDeps);
        return;
      case MAINTENANCE_JOBS.subscriptionLifecycle:
        await sweepSubscriptions(subscriptionDeps);
        return;
      default:
        log.warn('unknown maintenance job', { jobName });
    }
  }

  async function start(): Promise<void> {
    queues = Object.values(QUEUE_NAMES).map((name) => createQueue(name, connection));
    const notificationsQueue = queues.find((q) => q.name === QUEUE_NAMES.notifications);
    if (!notificationsQueue) throw new Error('notifications queue not initialised');

    const notificationsWorker = new Worker(
      QUEUE_NAMES.notifications,
      async (job: Job) => processNotificationJob(job, notificationDeps),
      { connection, concurrency: config.concurrency },
    );

    const appointmentsWorker = new Worker(
      QUEUE_NAMES.appointments,
      async (job: Job) => processAppointmentReminder(job, appointmentDeps),
      { connection, concurrency: config.concurrency },
    );

    const maintenanceQueue = queues.find((q) => q.name === QUEUE_NAMES.maintenance);
    const maintenanceWorker = new Worker(
      QUEUE_NAMES.maintenance,
      async (job: Job) => runMaintenance(job.name),
      { connection, concurrency: 1 },
    );

    const subscriptionsWorker = new Worker(
      QUEUE_NAMES.subscriptions,
      async () => {
        await sweepSubscriptions(subscriptionDeps);
      },
      { connection, concurrency: 1 },
    );

    workers = [notificationsWorker, appointmentsWorker, maintenanceWorker, subscriptionsWorker];

    for (const worker of workers) {
      worker.on('failed', (job, err) => {
        log.error('job failed', {
          queue: worker.name,
          jobId: job?.id,
          jobName: job?.name,
          attemptsMade: job?.attemptsMade,
          reason: err.name,
        });
      });
      worker.on('error', (err) => log.error('worker error', { queue: worker.name, message: err.message }));
    }

    if (maintenanceQueue) await registerSchedules(maintenanceQueue, log);
    log.info('worker started', { queues: Object.values(QUEUE_NAMES), concurrency: config.concurrency });
  }

  async function stop(): Promise<void> {
    for (const worker of workers) await worker.close();
    for (const queue of queues) await queue.close();
    workers = [];
    queues = [];
    log.info('worker stopped');
  }

  return { start, stop, runMaintenanceOnce: runMaintenance };
}
