/**
 * Hermetic test environment.
 * Integration tests ALWAYS run against a dedicated test database — never the dev DB.
 */
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../../..', '.env') });

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://clinicpro:clinicpro_dev@localhost:5432/clinicpro_test?schema=public';
process.env.REDIS_URL = process.env.TEST_REDIS_URL ?? 'redis://localhost:6379';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-that-is-long-enough-0001';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-that-is-long-enough-001';
process.env.JWT_ACCESS_TTL = '900';
process.env.JWT_REFRESH_TTL_DAYS = '30';
process.env.BCRYPT_ROUNDS = '10'; // faster hashing in tests
process.env.CORS_ORIGINS = 'http://localhost:3000';
process.env.LOG_LEVEL = 'error';
process.env.APP_URL = 'http://localhost:4000';
process.env.WEB_URL = 'http://localhost:3000';
process.env.SUPER_ADMIN_EMAIL = 'test-super@clinicpro.test';
process.env.SUPER_ADMIN_PASSWORD = 'SuperTest@12345';

if (!process.env.DATABASE_URL.includes('_test')) {
  throw new Error('Refusing to run integration tests against a non-test database.');
}
