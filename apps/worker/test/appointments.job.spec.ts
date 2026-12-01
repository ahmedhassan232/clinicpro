import type { PrismaClient } from '@prisma/client';
import { scheduleUpcomingReminders, sweepNoShows, type AppointmentJobDeps } from '../src/jobs/appointments.job';
import { Logger } from '../src/logger';

const log = new Logger('test', 'error');

interface AppointmentPrismaMock {
  appointment: { findMany: jest.Mock; findUnique: jest.Mock; update: jest.Mock };
  appointmentReminder: { create: jest.Mock };
  appointmentStatusHistory: { create: jest.Mock };
  auditLog: { create: jest.Mock };
  $transaction: jest.Mock;
}

function buildPrisma(): AppointmentPrismaMock {
  const mock: AppointmentPrismaMock = {
    appointment: {
      findMany: jest.fn().mockResolvedValue([]),
      findUnique: jest.fn(),
      update: jest.fn().mockResolvedValue({}),
    },
    appointmentReminder: { create: jest.fn().mockImplementation(({ data }) => ({ id: `rem_${data.appointmentId}` })) },
    appointmentStatusHistory: { create: jest.fn().mockResolvedValue({}) },
    auditLog: { create: jest.fn().mockResolvedValue({}) },
    $transaction: jest.fn(),
  };
  // Interactive transaction mock: run the callback against the same fake.
  mock.$transaction.mockImplementation(async (arg: unknown) => {
    if (typeof arg === 'function') return (arg as (tx: unknown) => Promise<unknown>)(mock);
    return Promise.all(arg as Promise<unknown>[]);
  });
  return mock;
}

function buildDeps(prisma: AppointmentPrismaMock): AppointmentJobDeps {
  return {
    prisma: prisma as unknown as PrismaClient,
    log,
    enqueueNotificationDelivery: jest.fn().mockResolvedValue(undefined),
    reminderLeadHours: 24,
    reminderChannel: 'SMS',
    noShowGraceMinutes: 120,
  };
}

describe('appointment worker', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('schedules one reminder per upcoming appointment and only inside the configured window', async () => {
    const prisma = buildPrisma();
    prisma.appointment.findMany.mockResolvedValue([{ id: 'appt_1', startsAt: new Date() }]);
    const deps = buildDeps(prisma);

    const now = new Date('2026-11-28T09:00:00.000Z');
    const reminderIds = await scheduleUpcomingReminders(deps, now);

    expect(reminderIds).toEqual(['rem_appt_1']);
    expect(prisma.appointment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          reminders: { none: {} },
          startsAt: { gte: now, lte: new Date(now.getTime() + 24 * 3600 * 1000) },
        }),
      }),
    );
    expect(prisma.appointmentReminder.create).toHaveBeenCalledWith({
      data: { appointmentId: 'appt_1', channel: 'SMS', scheduledFor: now },
    });
  });

  it('marks overdue appointments as NO_SHOW with status history and an audit entry', async () => {
    const prisma = buildPrisma();
    prisma.appointment.findMany.mockResolvedValue([{ id: 'appt_2', clinicId: 'clinic_1', status: 'CONFIRMED' }]);
    prisma.appointment.findUnique.mockResolvedValue({ status: 'CONFIRMED' });
    const deps = buildDeps(prisma);

    const updated = await sweepNoShows(deps, new Date('2026-11-28T18:00:00.000Z'));

    expect(updated).toBe(1);
    expect(prisma.appointment.update).toHaveBeenCalledWith({ where: { id: 'appt_2' }, data: { status: 'NO_SHOW' } });
    expect(prisma.appointmentStatusHistory.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ fromStatus: 'CONFIRMED', toStatus: 'NO_SHOW' }) }),
    );
    expect(prisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'appointment.no_show', clinicId: 'clinic_1' }),
      }),
    );
  });

  it('does not touch appointments that were checked in or already completed', async () => {
    const prisma = buildPrisma();
    prisma.appointment.findMany.mockResolvedValue([{ id: 'appt_3', clinicId: 'clinic_1', status: 'PENDING' }]);
    prisma.appointment.findUnique.mockResolvedValue({ status: 'COMPLETED' });
    const deps = buildDeps(prisma);

    const updated = await sweepNoShows(deps, new Date('2026-11-28T18:00:00.000Z'));

    expect(updated).toBe(0);
    expect(prisma.appointment.update).not.toHaveBeenCalled();
  });
});
