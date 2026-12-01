/**
 * Server-side API client.
 * All clinic data flows through the Next.js server; the browser never talks to
 * the API directly and never holds a token or medical data in local storage.
 */
import 'server-only';
import { getAccessToken, getActiveClinicId } from './session';

const API_BASE = process.env.API_INTERNAL_URL ?? 'http://localhost:4000/api/v1';

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: { page: number; pageSize: number; total: number; totalPages: number };
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Send the active clinic header (default true). */
  scoped?: boolean;
  /** Skip auth header (public endpoints). */
  anonymous?: boolean;
  cache?: RequestCache;
}

function buildApiError(status: number, payload: Record<string, unknown>): ApiError {
  const error = (payload.error ?? {}) as { code?: string; message?: string; details?: unknown };
  const detailText = Array.isArray(error.details)
    ? error.details.filter((item): item is string => typeof item === 'string').join('، ')
    : '';
  const message = detailText
    ? `${error.message ?? 'حدث خطأ غير متوقع.'} (${detailText})`
    : (error.message ?? 'حدث خطأ غير متوقع.');
  return new ApiError(status, error.code ?? 'UNKNOWN', message);
}

export async function apiFetch<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { method = 'GET', body, scoped = true, anonymous = false, cache = 'no-store' } = options;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  if (!anonymous) {
    const token = getAccessToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  if (scoped) {
    const clinicId = getActiveClinicId();
    if (clinicId) headers['X-Clinic-Id'] = clinicId;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    cache,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const text = await res.text();
  const payload = text ? (JSON.parse(text) as Record<string, unknown>) : {};

  if (!res.ok) throw buildApiError(res.status, payload);
  return (payload.data ?? payload) as T;
}

/** Same as apiFetch but returns the full envelope (needed for pagination meta). */
export async function apiFetchEnvelope<T>(path: string, options: ApiRequestOptions = {}): Promise<ApiEnvelope<T>> {
  const { method = 'GET', body, scoped = true, anonymous = false, cache = 'no-store' } = options;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (!anonymous) {
    const token = getAccessToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }
  if (scoped) {
    const clinicId = getActiveClinicId();
    if (clinicId) headers['X-Clinic-Id'] = clinicId;
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    cache,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  const payload = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  if (!res.ok) throw buildApiError(res.status, payload);
  return payload as unknown as ApiEnvelope<T>;
}
