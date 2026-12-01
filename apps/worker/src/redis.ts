import IORedis from 'ioredis';
import type { ConnectionOptions } from 'bullmq';
import { Logger } from './logger';

const log = new Logger('redis');

/**
 * Parses a Redis URL into BullMQ connection options.
 * Passing options (instead of a shared client) lets BullMQ create the dedicated
 * blocking connections its workers require.
 */
export function redisConnectionOptions(redisUrl: string): ConnectionOptions {
  const url = new URL(redisUrl);
  const isTls = url.protocol === 'rediss:';
  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    username: url.username || undefined,
    password: url.password || undefined,
    db: url.pathname && url.pathname !== '/' ? Number(url.pathname.replace('/', '')) : undefined,
    ...(isTls ? { tls: {} } : {}),
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
  };
}

/** Dedicated connection used for health checks and graceful shutdown. */
export function createRedisConnection(redisUrl: string): IORedis {
  const connection = new IORedis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    retryStrategy: (attempt) => Math.min(attempt * 500, 10_000),
  });
  connection.on('error', (err: Error) => log.error('Redis connection error', { message: err.message }));
  connection.on('ready', () => log.info('Redis connection ready'));
  return connection;
}
