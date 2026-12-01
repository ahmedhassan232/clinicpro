import { loadWorkerConfig } from './env';
import { Logger } from './logger';
import { createPrismaClient } from './prisma';
import { createRedisConnection } from './redis';
import { createWorkerApp } from './worker-app';

async function bootstrap(): Promise<void> {
  const log = new Logger('bootstrap', 'debug');
  const config = loadWorkerConfig();

  const prisma = createPrismaClient(config.app.DATABASE_URL);
  const redis = createRedisConnection(config.app.REDIS_URL);
  const app = createWorkerApp(config, prisma);

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    log.info('shutdown requested', { signal });
    try {
      await app.stop();
      await prisma.$disconnect();
      redis.disconnect();
      log.info('shutdown complete');
      process.exit(0);
    } catch (error) {
      log.error('shutdown failed', { message: error instanceof Error ? error.message : 'unknown' });
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));

  await prisma.$connect();
  log.info('database connected');
  await app.start();

  // Optional one-shot mode: `WORKER_RUN_ONCE=<job>` executes a single sweep then exits.
  const runOnce = process.env.WORKER_RUN_ONCE;
  if (runOnce) {
    await app.runMaintenanceOnce(runOnce);
    log.info('one-shot job completed', { job: runOnce });
    await app.stop();
    await prisma.$disconnect();
    redis.disconnect();
    process.exit(0);
  }
}

bootstrap().catch((error: unknown) => {
  const log = new Logger('bootstrap');
  log.error('worker failed to start', { message: error instanceof Error ? error.message : 'unknown' });
  process.exit(1);
});
