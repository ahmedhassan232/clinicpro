import { PrismaClient } from '@prisma/client';
import { Logger } from './logger';

const log = new Logger('prisma');

export function createPrismaClient(databaseUrl: string): PrismaClient {
  const prisma = new PrismaClient({
    datasources: { db: { url: databaseUrl } },
    log: [{ emit: 'event', level: 'error' }],
  });
  prisma.$on('error', (event) => log.error('database error', { message: event.message }));
  return prisma;
}
