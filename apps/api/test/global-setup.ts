/**
 * Applies migrations and seeds RBAC/plans into the dedicated test database
 * before the integration suite runs.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

export default async function globalSetup(): Promise<void> {
  const apiDir = path.resolve(__dirname, '..');
  const repoRoot = path.resolve(apiDir, '../..');
  dotenv.config({ path: path.join(repoRoot, '.env') });

  const schema = path.join(repoRoot, 'prisma/schema.prisma');
  const isWin = process.platform === 'win32';
  const prismaBin = path.join(apiDir, `node_modules/.bin/prisma${isWin ? '.cmd' : ''}`);
  const tsNodeBin = path.join(apiDir, `node_modules/.bin/ts-node${isWin ? '.cmd' : ''}`);

  const testUrl =
    process.env.TEST_DATABASE_URL ??
    'postgresql://clinicpro:clinicpro_dev@localhost:5432/clinicpro_test?schema=public';

  if (!testUrl.includes('_test')) {
    throw new Error('TEST_DATABASE_URL must point to a *_test database.');
  }

  const env = {
    ...process.env,
    DATABASE_URL: testUrl,
    NODE_ENV: 'test',
    JWT_ACCESS_SECRET: 'test-access-secret-that-is-long-enough-0001',
    JWT_REFRESH_SECRET: 'test-refresh-secret-that-is-long-enough-001',
    SUPER_ADMIN_EMAIL: 'test-super@clinicpro.test',
    SUPER_ADMIN_PASSWORD: 'SuperTest@12345',
  };

  if (!existsSync(prismaBin)) throw new Error(`prisma CLI not found at ${prismaBin}`);

  // Reset the test schema, then apply migrations and seed roles/plans.
  execFileSync(prismaBin, ['migrate', 'reset', '--force', '--skip-generate', `--schema=${schema}`], {
    cwd: repoRoot,
    env,
    stdio: 'inherit',
    shell: isWin,
  });

  execFileSync(tsNodeBin, ['--transpile-only', 'prisma/seed.ts'], {
    cwd: apiDir,
    env,
    stdio: 'inherit',
    shell: isWin,
  });
}
