import { createHash, randomBytes } from 'crypto';

/** SHA-256 hex digest — used for opaque refresh/session tokens at rest. */
export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Cryptographically random opaque token (refresh tokens, invitations, resets). */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

/** URL-safe slug from a clinic name (supports Arabic by transliteration fallback). */
export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^\u0600-\u06FFa-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `clinic-${randomBytes(3).toString('hex')}`;
}

/** Generate a human-readable sequential-looking number suffix. */
export function randomSuffix(length = 6): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}
