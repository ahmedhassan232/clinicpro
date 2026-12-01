import type { Job } from 'bullmq';
import type { PrismaClient } from '@prisma/client';
import type { DeliverNotificationJob } from '../queues';
import type { TransportRegistry, OutboundChannel } from '../transports';
import { Logger } from '../logger';

const OUTBOUND_CHANNELS: OutboundChannel[] = ['EMAIL', 'SMS', 'WHATSAPP'];

function isOutbound(channel: string): channel is OutboundChannel {
  return (OUTBOUND_CHANNELS as string[]).includes(channel);
}

export interface NotificationJobDeps {
  prisma: PrismaClient;
  transports: TransportRegistry;
  log: Logger;
}

async function resolveDestination(
  prisma: PrismaClient,
  channel: OutboundChannel,
  recipientId: string | null,
  data: Record<string, unknown> | null,
): Promise<string | null> {
  const wantsEmail = channel === 'EMAIL';

  if (recipientId) {
    const user = await prisma.user.findUnique({
      where: { id: recipientId },
      select: { email: true, phone: true },
    });
    const destination = wantsEmail ? user?.email ?? null : user?.phone ?? null;
    if (destination) return destination;
  }

  const patientId = typeof data?.patientId === 'string' ? data.patientId : null;
  if (patientId) {
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
      select: { email: true, phone: true, deletedAt: true },
    });
    if (patient && !patient.deletedAt) {
      return wantsEmail ? patient.email : patient.phone;
    }
  }
  return null;
}

/**
 * Delivers one queued notification through the configured transport.
 *
 * Design rules honoured here:
 * - Idempotent: an already-SENT notification is skipped.
 * - Never fakes success: without a configured provider the notification is
 *   marked FAILED with an explicit reason and the job completes (no retry storm).
 * - Never logs destinations, message bodies or any patient data.
 */
export async function processNotificationJob(
  job: Job<DeliverNotificationJob>,
  deps: NotificationJobDeps,
): Promise<void> {
  const { prisma, transports, log } = deps;

  const notification = await prisma.notification.findUnique({ where: { id: job.data.notificationId } });
  if (!notification) {
    log.warn('notification not found, dropping job', { notificationId: job.data.notificationId });
    return;
  }
  if (notification.status === 'SENT') {
    log.debug('notification already delivered', { notificationId: notification.id });
    return;
  }
  if (!isOutbound(notification.channel)) {
    // IN_APP notifications are delivered by the API when they are created.
    await prisma.notification.update({
      where: { id: notification.id },
      data: { status: 'SENT', sentAt: notification.sentAt ?? new Date() },
    });
    return;
  }

  const channel = notification.channel;
  const transport = transports[channel];
  if (!transport) {
    await prisma.notification.update({
      where: { id: notification.id },
      data: {
        status: 'FAILED',
        attempts: { increment: 1 },
        lastError: `NO_PROVIDER_CONFIGURED:${channel}`,
      },
    });
    log.warn('no transport configured for channel; notification left undelivered', {
      notificationId: notification.id,
      channel,
    });
    return;
  }

  const data = (notification.data as Record<string, unknown> | null) ?? null;
  const destination = await resolveDestination(prisma, channel, notification.recipientId, data);
  if (!destination) {
    await prisma.notification.update({
      where: { id: notification.id },
      data: { status: 'FAILED', attempts: { increment: 1 }, lastError: 'NO_DESTINATION' },
    });
    log.warn('notification has no usable destination', { notificationId: notification.id, channel });
    return;
  }

  await prisma.notification.update({
    where: { id: notification.id },
    data: { status: 'SENDING', attempts: { increment: 1 } },
  });

  try {
    const result = await transport.send({
      channel,
      to: destination,
      title: notification.title,
      body: notification.body,
      metadata: data ?? undefined,
    });
    await prisma.notification.update({
      where: { id: notification.id },
      data: { status: 'SENT', sentAt: new Date(), providerRef: result.providerRef, lastError: null },
    });
    log.info('notification delivered', { notificationId: notification.id, channel, provider: transport.provider });
  } catch (error) {
    const reason = error instanceof Error ? error.name : 'UNKNOWN_ERROR';
    await prisma.notification.update({
      where: { id: notification.id },
      data: { status: 'FAILED', lastError: `DELIVERY_ERROR:${reason}` },
    });
    log.error('notification delivery failed', { notificationId: notification.id, channel, reason });
    throw error; // let BullMQ retry with exponential backoff
  }
}
