import { Inject, Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import type { AppConfig } from '@clinicpro/config';
import { APP_CONFIG } from '../../config/config.module';
import { PrismaService } from '../../prisma/prisma.service';

export interface CreateNotificationDto {
  clinicId?: string | null;
  recipientId?: string | null;
  channel: 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP';
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

/**
 * Notification dispatcher.
 * - IN_APP notifications are delivered immediately (SENT).
 * - External channels are queued via BullMQ/Redis when available;
 *   otherwise they stay QUEUED for the worker (never silently dropped).
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private queue: Queue | null = null;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async create(dto: CreateNotificationDto) {
    const notification = await this.prisma.notification.create({
      data: {
        clinicId: dto.clinicId ?? null,
        recipientId: dto.recipientId ?? null,
        channel: dto.channel,
        title: dto.title,
        body: dto.body,
        data: (dto.data ?? {}) as never,
        status: dto.channel === 'IN_APP' ? 'SENT' : 'QUEUED',
        sentAt: dto.channel === 'IN_APP' ? new Date() : null,
      },
    });

    if (dto.channel !== 'IN_APP') {
      await this.enqueue(notification.id);
    }
    return notification;
  }

  async listForUser(userId: string, unreadOnly = false) {
    return this.prisma.notification.findMany({
      where: { recipientId: userId, ...(unreadOnly ? { readAt: null } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markRead(userId: string, notificationId: string) {
    return this.prisma.notification.updateMany({
      where: { id: notificationId, recipientId: userId },
      data: { readAt: new Date() },
    });
  }

  async markAllRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { recipientId: userId, readAt: null },
      data: { readAt: new Date() },
    });
  }

  private async enqueue(notificationId: string): Promise<void> {
    try {
      if (!this.queue) {
        const connection = new IORedis(this.config.REDIS_URL, { maxRetriesPerRequest: null, enableReadyCheck: false });
        this.queue = new Queue('notifications', { connection });
      }
      await this.queue.add('deliver', { notificationId }, { attempts: 3, backoff: { type: 'exponential', delay: 5000 } });
    } catch (err) {
      // Queue unavailable (e.g. Redis down in dev): notification stays QUEUED for retry.
      this.logger.warn(`Notification ${notificationId} enqueue failed: ${(err as Error).message}`);
    }
  }
}
