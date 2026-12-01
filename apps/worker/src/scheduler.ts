import type { Queue } from 'bullmq';
import { Logger } from './logger';

export const MAINTENANCE_JOBS = {
  appointmentReminders: 'appointment-reminders',
  appointmentNoShow: 'appointment-no-show',
  subscriptionLifecycle: 'subscription-lifecycle',
} as const;

export interface RepeatableSchedule {
  name: string;
  /** Cron expression (UTC). */
  pattern: string;
}

/**
 * Schedules the recurring sweeps. Schedules are declared once and are
 * idempotent on restart: BullMQ keys repeatable jobs by name + pattern, so
 * restarting the worker does not duplicate them.
 */
export const REPEATABLE_SCHEDULES: RepeatableSchedule[] = [
  { name: MAINTENANCE_JOBS.appointmentReminders, pattern: '*/5 * * * *' },
  { name: MAINTENANCE_JOBS.appointmentNoShow, pattern: '*/15 * * * *' },
  { name: MAINTENANCE_JOBS.subscriptionLifecycle, pattern: '7 * * * *' },
];

export async function registerSchedules(queue: Queue, log: Logger): Promise<void> {
  for (const schedule of REPEATABLE_SCHEDULES) {
    await queue.add(
      schedule.name,
      { scheduled: true },
      {
        repeat: { pattern: schedule.pattern },
        removeOnComplete: { count: 50 },
        removeOnFail: { count: 50 },
      },
    );
    log.info('repeatable schedule registered', { job: schedule.name, pattern: schedule.pattern });
  }
}
