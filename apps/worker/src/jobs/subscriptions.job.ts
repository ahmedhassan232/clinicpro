import { Prisma, type PrismaClient } from '@prisma/client';
import { Logger } from '../logger';

export interface SubscriptionJobDeps {
  prisma: PrismaClient;
  log: Logger;
  trialNoticeDays: number;
}

const OWNER_ROLE = 'clinic_owner';

/** Resolves the clinic owner user id (used as the notification recipient). */
async function findClinicOwnerId(prisma: PrismaClient, clinicId: string): Promise<string | null> {
  const membership = await prisma.clinicMember.findFirst({
    where: {
      clinicId,
      status: 'ACTIVE',
      userRoles: { some: { role: { name: OWNER_ROLE } } },
    },
    select: { userId: true },
    orderBy: { joinedAt: 'asc' },
  });
  return membership?.userId ?? null;
}

async function hasDedupeKey(prisma: PrismaClient, dedupeKey: string): Promise<boolean> {
  const existing = await prisma.notification.findFirst({
    where: { data: { path: ['dedupeKey'], equals: dedupeKey } },
    select: { id: true },
  });
  return existing !== null;
}

export interface SubscriptionSweepResult {
  expired: number;
  trialNotices: number;
}

/**
 * Applies subscription lifecycle rules that must not depend on a user visiting
 * the app: expiring trials/periods and trial-ending notices.
 * All thresholds come from configuration; nothing is hardcoded here.
 */
export async function sweepSubscriptions(
  deps: SubscriptionJobDeps,
  now = new Date(),
): Promise<SubscriptionSweepResult> {
  const { prisma, log, trialNoticeDays } = deps;
  let expired = 0;

  // 1. Expire trials whose trial window has passed.
  const expiredTrials = await prisma.subscription.findMany({
    where: { status: 'TRIAL', trialEndsAt: { lt: now } },
    select: { id: true, clinicId: true, trialEndsAt: true },
    take: 500,
  });
  for (const subscription of expiredTrials) {
    await prisma.$transaction([
      prisma.subscription.update({ where: { id: subscription.id }, data: { status: 'EXPIRED' } }),
      prisma.auditLog.create({
        data: {
          clinicId: subscription.clinicId,
          action: 'subscription.expired',
          entityType: 'Subscription',
          entityId: subscription.id,
          metadata: { automated: true, reason: 'TRIAL_ENDED' },
        },
      }),
    ]);
    expired += 1;
  }

  // 2. Expire paid periods that ended without renewal.
  const expiredPeriods = await prisma.subscription.findMany({
    where: { status: 'ACTIVE', currentPeriodEnd: { lt: now } },
    select: { id: true, clinicId: true },
    take: 500,
  });
  for (const subscription of expiredPeriods) {
    await prisma.$transaction([
      prisma.subscription.update({ where: { id: subscription.id }, data: { status: 'EXPIRED' } }),
      prisma.auditLog.create({
        data: {
          clinicId: subscription.clinicId,
          action: 'subscription.expired',
          entityType: 'Subscription',
          entityId: subscription.id,
          metadata: { automated: true, reason: 'PERIOD_ENDED' },
        },
      }),
    ]);
    expired += 1;
  }

  // 3. Notify owners about trials that are about to end (once per trial window).
  const noticeWindowEnd = new Date(now.getTime() + trialNoticeDays * 24 * 3600 * 1000);
  const endingTrials = await prisma.subscription.findMany({
    where: { status: 'TRIAL', trialEndsAt: { gte: now, lte: noticeWindowEnd } },
    select: { id: true, clinicId: true, trialEndsAt: true },
    take: 500,
  });

  let trialNotices = 0;
  for (const subscription of endingTrials) {
    const dedupeKey = `trial-ending:${subscription.id}:${subscription.trialEndsAt?.toISOString() ?? 'unknown'}`;
    if (await hasDedupeKey(prisma, dedupeKey)) continue;
    const ownerId = await findClinicOwnerId(prisma, subscription.clinicId);
    if (!ownerId) continue;

    const daysLeft = Math.max(
      0,
      Math.ceil(((subscription.trialEndsAt?.getTime() ?? now.getTime()) - now.getTime()) / (24 * 3600 * 1000)),
    );
    await prisma.notification.create({
      data: {
        clinicId: subscription.clinicId,
        recipientId: ownerId,
        channel: 'IN_APP',
        title: 'اشتراكك التجريبي على وشك الانتهاء',
        body: `يتبقى ${daysLeft} يوم على انتهاء الفترة التجريبية. يمكنك التجديد من صفحة الاشتراك.`,
        status: 'SENT',
        sentAt: now,
        data: {
          dedupeKey,
          subscriptionId: subscription.id,
          daysLeft,
        } satisfies Prisma.InputJsonObject,
      },
    });
    trialNotices += 1;
  }

  log.info('subscription sweep finished', { expired, trialNotices });
  return { expired, trialNotices };
}
