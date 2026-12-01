#!/usr/bin/env node
/**
 * Ops helper: enqueue a one-off worker job.
 * Usage: node scripts/enqueue-job.mjs <queue> <jobName> [jsonPayload]
 * Example: node scripts/enqueue-job.mjs maintenance appointment-reminders
 */
import { Queue } from 'bullmq';

const [, , queueName, jobName, payload = '{}'] = process.argv;
if (!queueName || !jobName) {
  console.error('usage: node scripts/enqueue-job.mjs <queue> <jobName> [jsonPayload]');
  process.exit(1);
}

const url = new URL(process.env.REDIS_URL ?? 'redis://localhost:6379');
const queue = new Queue(queueName, {
  connection: {
    host: url.hostname,
    port: Number(url.port || 6379),
    password: url.password || undefined,
    maxRetriesPerRequest: null,
  },
});

await queue.add(jobName, JSON.parse(payload));
console.log(`enqueued ${jobName} on ${queueName}`);
await queue.close();
