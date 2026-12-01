import type { Job } from 'bullmq';
import type { Notification, PrismaClient } from '@prisma/client';
import { processNotificationJob } from '../src/jobs/notifications.job';
import { LoggingTransport, type TransportRegistry } from '../src/transports';
import { Logger } from '../src/logger';

type NotificationRow = Pick<
  Notification,
  'id' | 'channel' | 'status' | 'recipientId' | 'title' | 'body' | 'data' | 'sentAt'
>;

function buildNotification(overrides: Partial<NotificationRow> = {}): NotificationRow {
  return {
    id: 'notif_1',
    channel: 'SMS',
    status: 'QUEUED',
    recipientId: null,
    title: 'تذكير بموعدك',
    body: 'لديك موعد غدًا',
    data: { patientId: 'patient_1' },
    sentAt: null,
    ...overrides,
  };
}

interface PrismaMock {
  notification: { findUnique: jest.Mock; update: jest.Mock };
  user: { findUnique: jest.Mock };
  patient: { findUnique: jest.Mock };
}

function buildPrisma(notification: NotificationRow | null): PrismaMock {
  return {
    notification: {
      findUnique: jest.fn().mockResolvedValue(notification),
      update: jest.fn().mockResolvedValue(notification),
    },
    user: { findUnique: jest.fn().mockResolvedValue(null) },
    patient: {
      findUnique: jest.fn().mockResolvedValue({ phone: '01000000000', email: null, deletedAt: null }),
    },
  };
}

const job = { data: { notificationId: 'notif_1' } } as unknown as Job<{ notificationId: string }>;
const silentLogger = new Logger('test', 'error');

describe('notification delivery worker', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('does nothing for notifications that were already delivered', async () => {
    const prisma = buildPrisma(buildNotification({ status: 'SENT' }));
    await processNotificationJob(job, {
      prisma: prisma as unknown as PrismaClient,
      transports: {},
      log: silentLogger,
    });
    expect(prisma.notification.update).not.toHaveBeenCalled();
  });

  it('marks the notification FAILED with an explicit reason when no provider is configured', async () => {
    const prisma = buildPrisma(buildNotification());
    await processNotificationJob(job, {
      prisma: prisma as unknown as PrismaClient,
      transports: {},
      log: silentLogger,
    });
    expect(prisma.notification.update).toHaveBeenCalledWith({
      where: { id: 'notif_1' },
      data: { status: 'FAILED', attempts: { increment: 1 }, lastError: 'NO_PROVIDER_CONFIGURED:SMS' },
    });
  });

  it('marks the notification FAILED when no destination can be resolved', async () => {
    const prisma = buildPrisma(buildNotification());
    prisma.patient.findUnique.mockResolvedValue(null);
    const transports: TransportRegistry = { SMS: new LoggingTransport('SMS', silentLogger) };

    await processNotificationJob(job, {
      prisma: prisma as unknown as PrismaClient,
      transports,
      log: silentLogger,
    });

    expect(prisma.notification.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'FAILED', attempts: { increment: 1 }, lastError: 'NO_DESTINATION' } }),
    );
  });

  it('delivers through the configured transport and records the provider reference', async () => {
    const prisma = buildPrisma(buildNotification());
    const transports: TransportRegistry = { SMS: new LoggingTransport('SMS', silentLogger) };

    await processNotificationJob(job, {
      prisma: prisma as unknown as PrismaClient,
      transports,
      log: silentLogger,
    });

    const sentUpdate = prisma.notification.update.mock.calls.at(-1)?.[0] as {
      data: { status: string; providerRef: string };
    };
    expect(sentUpdate.data.status).toBe('SENT');
    expect(sentUpdate.data.providerRef).toMatch(/^log-/);
    // Privacy: the log transport must not print the destination number.
    const logged = JSON.stringify((console.log as jest.Mock).mock.calls);
    expect(logged).not.toContain('01000000000');
  });

  it('records the failure reason and rethrows so BullMQ can retry', async () => {
    const prisma = buildPrisma(buildNotification());
    const failing: TransportRegistry = {
      SMS: {
        channel: 'SMS',
        provider: 'broken',
        send: jest.fn().mockRejectedValue(new RangeError('provider down')),
      },
    };

    await expect(
      processNotificationJob(job, {
        prisma: prisma as unknown as PrismaClient,
        transports: failing,
        log: silentLogger,
      }),
    ).rejects.toThrow('provider down');

    expect(prisma.notification.update).toHaveBeenCalledWith({
      where: { id: 'notif_1' },
      data: { status: 'FAILED', lastError: 'DELIVERY_ERROR:RangeError' },
    });
  });
});
