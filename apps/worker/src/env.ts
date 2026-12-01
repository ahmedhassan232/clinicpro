import { loadConfig, type AppConfig } from '@clinicpro/config';

/**
 * Worker configuration. Reuses the shared, validated environment schema so the
 * worker can never start with missing secrets or an invalid Redis URL.
 */
export interface WorkerConfig {
  app: AppConfig;
  concurrency: number;
  reminderLeadHours: number;
  reminderChannel: 'IN_APP' | 'EMAIL' | 'SMS' | 'WHATSAPP';
  noShowGraceMinutes: number;
  trialNoticeDays: number;
}

export function loadWorkerConfig(env: NodeJS.ProcessEnv = process.env): WorkerConfig {
  const app = loadConfig(env);
  return {
    app,
    concurrency: app.WORKER_CONCURRENCY,
    reminderLeadHours: app.REMINDER_LEAD_HOURS,
    reminderChannel: app.REMINDER_CHANNEL,
    noShowGraceMinutes: app.APPOINTMENT_NO_SHOW_GRACE_MINUTES,
    trialNoticeDays: app.TRIAL_ENDING_NOTICE_DAYS,
  };
}
