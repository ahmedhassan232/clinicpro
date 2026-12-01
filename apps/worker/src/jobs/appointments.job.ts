import type { Job } from 'bullmq';
import { Prisma, type AppointmentStatus, type NotificationChannel, type PrismaClient } from '@prisma/client';
import type { AppointmentReminderJob } from '../queues';
import { Logger } from '../logger';

export interface AppointmentJobDeps {
  prisma: PrismaClient;
  log: Logger;
  /** Queues a notification for outbound delivery (implemented by the worker app). */
  enqueueNotificationDelivery: (notificationId: string) => Promise<void>;
  reminderLeadHours: number;
  reminderChannel: NotificationChannel;
  noShowGraceMinutes: number;
}

const REMINDABLE_STATUSES: AppointmentStatus[] = ['PENDING', 'CONFIRMED'];
const NO_SHOW_CANDIDATES: AppointmentStatus[] = ['PENDING', 'CONFIRMED'];

const AUTOMATED_ACTOR = null;

/** Human readable, bilingual reminder text. Contains no clinical detail. */
function reminderMessage(locale: 'ar' | 'en', startsAt: Date): { title: string; body: string } {
  const when = startsAt.toISOString();
  return locale === 'ar'
    ? { title: 'تذكير بموعدك', body: `لديك موعد في العيادة يوم ${when}. يُرجى الحضور قبل الموعد بعشر دقائق.` }
    : { title: 'Appointment reminder', body: `You have an appointment on ${when}. Please arrive ten minutes early.` };
}

/**
 * Creates the reminder record + notification for one appointment and queues the
 * delivery. Idempotent: `jobId` is derived from the reminder id, and an existing
 * reminder for the appointment is reused.
 */
export async function processAppointmentReminder(
  job: Job<AppointmentReminderJob>,
  deps: AppointmentJobDeps,
): Promise<void> {
  const { prisma, log } = deps;

  const reminder = await prisma.appointmentReminder.findUnique({
    where: { id: job.data.reminderId },
    include: {
      appointment: {
        select: {
          id: true,
          clinicId: true,
          patientId: true,
          startsAt: true,
          status: true,
        },
      },
    },
  });
  if (!reminder) {
    log.warn('reminder not found, dropping job', { reminderId: job.data.reminderId });
    return;
  }
  if (reminder.sentAt) {
    log.debug('reminder already dispatched', { reminderId: reminder.id });
    return;
  }
  if (!REMINDABLE_STATUSES.includes(reminder.appointment.status)) {
    log.debug('appointment no longer remindable', { appointmentId: reminder.appointment.id });
    return;
  }

  const message = reminderMessage('ar', reminder.appointment.startsAt);
  const notification = await prisma.notification.create({
    data: {
      clinicId: reminder.appointment.clinicId,
      recipientId: null,
      channel: reminder.channel,
      title: message.title,
      body: message.body,
      status: 'QUEUED',
      data: {
        patientId: reminder.appointment.patientId,
        appointmentId: reminder.appointment.id,
        dedupeKey: `appointment-reminder:${reminder.id}`,
      } satisfies Prisma.InputJsonObject,
    },
  });

  await prisma.appointmentReminder.update({
    where: { id: reminder.id },
    data: { sentAt: new Date() },
  });

  await deps.enqueueNotificationDelivery(notification.id);

  log.info('appointment reminder queued', {
    appointmentId: reminder.appointment.id,
    notificationId: notification.id,
    channel: reminder.channel,
  });
}

/**
 * Schedules reminders for every upcoming appointment that has none yet.
 * Returns the ids of reminders created so the caller can enqueue delivery jobs.
 */
export async function scheduleUpcomingReminders(deps: AppointmentJobDeps, now = new Date()): Promise<string[]> {
  const { prisma, log, reminderLeadHours, reminderChannel } = deps;
  const windowEnd = new Date(now.getTime() + reminderLeadHours * 3600 * 1000);

  const appointments = await prisma.appointment.findMany({
    where: {
      status: { in: REMINDABLE_STATUSES },
      startsAt: { gte: now, lte: windowEnd },
      reminders: { none: {} },
    },
    select: { id: true, startsAt: true },
    take: 500,
    orderBy: { startsAt: 'asc' },
  });

  const created: string[] = [];
  for (const appointment of appointments) {
    const reminder = await prisma.appointmentReminder.create({
      data: {
        appointmentId: appointment.id,
        channel: reminderChannel,
        scheduledFor: now,
      },
    });
    created.push(reminder.id);
  }
  if (created.length) log.info('appointment reminders scheduled', { count: created.length });
  return created;
}

/**
 * Marks appointments whose slot has passed (plus a grace period) as NO_SHOW.
 * Every transition is written to the status history and the audit log.
 */
export async function sweepNoShows(deps: AppointmentJobDeps, now = new Date()): Promise<number> {
  const { prisma, log, noShowGraceMinutes } = deps;
  const threshold = new Date(now.getTime() - noShowGraceMinutes * 60 * 1000);

  const candidates = await prisma.appointment.findMany({
    where: { status: { in: NO_SHOW_CANDIDATES }, endsAt: { lt: threshold } },
    select: { id: true, clinicId: true, status: true },
    take: 500,
  });

  let updated = 0;
  for (const appointment of candidates) {
    // The transaction returns whether the row was actually transitioned, so a
    // concurrent change (check-in, completion) is never counted as a no-show.
    const changed = await prisma.$transaction(async (tx): Promise<boolean> => {
      const current = await tx.appointment.findUnique({ where: { id: appointment.id }, select: { status: true } });
      if (!current || !NO_SHOW_CANDIDATES.includes(current.status)) return false;

      await tx.appointment.update({ where: { id: appointment.id }, data: { status: 'NO_SHOW' } });
      await tx.appointmentStatusHistory.create({
        data: {
          appointmentId: appointment.id,
          fromStatus: current.status,
          toStatus: 'NO_SHOW',
          changedById: AUTOMATED_ACTOR,
          notes: 'Marked automatically by the scheduler after the grace period.',
        },
      });
      await tx.auditLog.create({
        data: {
          clinicId: appointment.clinicId,
          actorId: AUTOMATED_ACTOR,
          action: 'appointment.no_show',
          entityType: 'Appointment',
          entityId: appointment.id,
          metadata: { automated: true, reason: 'PAST_SLOT_GRACE_PERIOD', graceMinutes: noShowGraceMinutes },
        },
      });
      return true;
    });
    if (changed) updated += 1;
  }
  if (updated) log.info('appointments marked as no-show', { count: updated });
  return updated;
}
