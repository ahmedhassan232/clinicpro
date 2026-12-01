/**
 * Server-only session helpers.
 * The access token lives in an HttpOnly cookie and is NEVER exposed to client JS.
 */
import 'server-only';
import { cookies } from 'next/headers';

export const ACCESS_COOKIE = 'clinicpro_access';
export const REFRESH_COOKIE = 'clinicpro_refresh';
export const CLINIC_COOKIE = 'clinicpro_clinic';

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
}

export function getAccessToken(): string | undefined {
  return cookies().get(ACCESS_COOKIE)?.value;
}

export function getActiveClinicId(): string | undefined {
  return cookies().get(CLINIC_COOKIE)?.value;
}

export function setAccessToken(token: string, maxAgeSeconds: number): void {
  cookies().set(ACCESS_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  });
}

export function setActiveClinic(clinicId: string): void {
  cookies().set(CLINIC_COOKIE, clinicId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSession(): void {
  cookies().delete(ACCESS_COOKIE);
  cookies().delete(REFRESH_COOKIE);
  cookies().delete(CLINIC_COOKIE);
}
