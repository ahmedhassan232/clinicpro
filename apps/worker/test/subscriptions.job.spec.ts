import type { PrismaClient } from '@prisma/client';
import { sweepSubscriptions, type SubscriptionJobDeps } from '../src/jobs/subscriptions.job';
import { Logger } from '../src/logger';

const log = new Logger('test', 'error');

interface SubscriptionPrismaMock {
  subscription: { findMany: jest.Mock; update: jest.Mock };
  notification: { findFirst: jest.Mock; create: jest.Mock };
  clinicMember: { findFirst: jest.Mock };
  auditLog: { create: jest.Mock };
  $transaction: jest.Mock;
}

function buildPrisma(): SubscriptionPrismaMock {
  const mock: SubscriptionPrismaMock = {
    subscription: { findMany: jest.fn(), update: jest.fn().mockResolvedValue({}) },
    notification: {
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({}),
    },
    clinicMember: { findFirst: jest.fn().mockResolvedValue({ userId: 'owner_1' }) },
    auditLog: { create: jest.fn().mockResolvedValue({}) },
    $transaction: jest.fn().mockImplementation(async (ops: Promise<unknown>[]) => Promise.all(ops)),
  };
  return mock;
}

function buildDeps(prisma: SubscriptionPrismaMock): SubscriptionJobDeps {
  return { prisma: prisma as unknown as PrismaClient, log, trialNoticeDays: 3 };
}

const now = new Date('2026-11-28T10:00:00.000Z');

describe('subscription lifecycle worker', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('expires ended trials and ended paid periods, writing an automated audit entry each time', async () => {
    const prisma = buildPrisma();
    prisma.subscription.findMany
      .mockResolvedValueOnce([{ id: 'sub_trial', clinicId: 'clinic_1', trialEndsAt: new Date('2026-11-20') }])
      .mockResolvedValueOnce([{ id: 'sub_paid', clinicId: 'clinic_2' }])
      .mockResolvedValueOnce([]);

    const result = await sweepSubscriptions(buildDeps(prisma), now);

    expect(result).toEqual({ expired: 2, trialNotices: 0 });
    expect(prisma.subscription.update).toHaveBeenCalledWith({ where: { id: 'sub_trial' }, data: { status: 'EXPIRED' } });
    expect(prisma.subscription.update).toHaveBeenCalledWith({ where: { id: 'sub_paid' }, data: { status: 'EXPIRED' } });
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(2);
  });

  it('notifies the clinic owner once per trial window', async () => {
    const prisma = buildPrisma();
    const trialEndsAt = new Date('2026-11-30T10:00:00.000Z');
    prisma.subscription.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: 'sub_trial', clinicId: 'clinic_1', trialEndsAt }]);

    const result = await sweepSubscriptions(buildDeps(prisma), now);

    expect(result.trialNotices).toBe(1);
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          channel: 'IN_APP',
          recipientId: 'owner_1',
          status: 'SENT',
          data: expect.objectContaining({ dedupeKey: `trial-ending:sub_trial:${trialEndsAt.toISOString()}`, daysLeft: 2 }),
        }),
      }),
    );
  });

  it('does not send a second trial-ending notice for the same window', async () => {
    const prisma = buildPrisma();
    prisma.subscription.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { id: 'sub_trial', clinicId: 'clinic_1', trialEndsAt: new Date('2026-11-30T10:00:00.000Z') },
      ]);
    prisma.notification.findFirst.mockResolvedValue({ id: 'existing_notification' });

    const result = await sweepSubscriptions(buildDeps(prisma), now);

    expect(result.trialNotices).toBe(0);
    expect(prisma.notification.create).not.toHaveBeenCalled();
  });
});
