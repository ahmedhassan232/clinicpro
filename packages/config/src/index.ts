/**
 * @clinicpro/config — validated environment configuration.
 * Fails fast at boot if required secrets are missing.
 */
import { z } from 'zod';

/** Treat empty env vars (e.g. `SMS_PROVIDER=`) as "not set" so defaults apply. */
const emptyAsUndefined = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  APP_PORT: z.coerce.number().int().positive().default(4000),
  APP_URL: z.string().url().default('http://localhost:4000'),
  WEB_URL: z.string().url().default('http://localhost:3000'),
  APP_TIMEZONE: z.string().default('Africa/Cairo'),
  APP_CURRENCY: z.string().default('EGP'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 chars'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 chars'),
  JWT_ACCESS_TTL: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(30),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  COOKIE_SECURE: z
    .string()
    .transform((v) => v === 'true')
    .default('false'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  LOG_LEVEL: z.string().default('log'),

  // --- Worker / background jobs (all configurable, no hardcoded business rules) ---
  WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(50).default(5),
  /** Hours before an appointment that a reminder is scheduled. */
  REMINDER_LEAD_HOURS: z.coerce.number().int().min(1).max(168).default(24),
  /** Channel used for appointment reminders. */
  REMINDER_CHANNEL: z.enum(['IN_APP', 'EMAIL', 'SMS', 'WHATSAPP']).default('SMS'),
  /** Grace period after an appointment end before it is marked NO_SHOW. */
  APPOINTMENT_NO_SHOW_GRACE_MINUTES: z.coerce.number().int().min(0).max(1440).default(120),
  /** Days before trial end that the clinic owner is notified. */
  TRIAL_ENDING_NOTICE_DAYS: z.coerce.number().int().min(1).max(30).default(3),
  /** Outbound delivery providers. `none` keeps messages QUEUED/FAILED with a reason instead of faking delivery. */
  EMAIL_PROVIDER: emptyAsUndefined(z.enum(['none', 'log']).default('none')),
  SMS_PROVIDER: emptyAsUndefined(z.enum(['none', 'log']).default('none')),
  WHATSAPP_PROVIDER: emptyAsUndefined(z.enum(['none', 'log']).default('none')),
});

export type AppConfig = z.infer<typeof envSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return parsed.data;
}
