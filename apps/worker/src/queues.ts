import { Queue, type ConnectionOptions, type JobsOptions } from 'bullmq';

/**
 * Queue names are part of the contract between the API and the worker
 * (the API enqueues `notifications` jobs from NotificationsService).
 */
export const QUEUE_NAMES = {
  notifications: 'notifications',
  appointments: 'appointments',
  subscriptions: 'subscriptions',
  maintenance: 'maintenance',
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

export interface DeliverNotificationJob {
  notificationId: string;
}

export interface AppointmentReminderJob {
  reminderId: string;
}

export const defaultJobOptions: JobsOptions = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 5_000 },
  removeOnComplete: { age: 24 * 3600, count: 5_000 },
  removeOnFail: { age: 7 * 24 * 3600, count: 5_000 },
};

export function createQueue(name: QueueName, connection: ConnectionOptions): Queue {
  return new Queue(name, { connection, defaultJobOptions });
}
