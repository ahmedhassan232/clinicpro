import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

/**
 * API base URL comes from app.json `extra.apiUrl` (per-build configuration) and
 * can be overridden with EXPO_PUBLIC_API_URL at build time.
 */
const configuredUrl =
  (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ?? 'http://localhost:4000/api/v1';
const BASE_URL: string = configuredUrl;

const TOKEN_KEY = 'clinicpro.doctor.accessToken';
const REFRESH_KEY = 'clinicpro.doctor.refreshToken';
const CLINIC_KEY = 'clinicpro.doctor.activeClinic';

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

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function saveTokens(accessToken: string, refreshToken?: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, accessToken);
  if (refreshToken) await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
}

export async function clearTokens(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
}

export interface RequestOptions extends RequestInit {
  /** Sends the active-clinic header expected by clinic (staff) endpoints. */
  scoped?: boolean;
}

async function request<T>(path: string, init: RequestOptions = {}): Promise<T> {
  const { scoped = false, ...rest } = init;
  const token = await getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(rest.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (scoped) {
    const clinicId = await SecureStore.getItemAsync(CLINIC_KEY);
    if (clinicId) headers['X-Clinic-Id'] = clinicId;
  }

  const response = await fetch(`${BASE_URL}${path}`, { ...rest, headers });
  const text = await response.text();
  const payload = text ? (JSON.parse(text) as Record<string, unknown>) : {};

  if (!response.ok) {
    const error = (payload.error ?? {}) as { code?: string; message?: string };
    throw new ApiError(response.status, error.code ?? 'UNKNOWN', error.message ?? 'تعذر الاتصال بالخادم.');
  }
  return (payload as unknown as ApiEnvelope<T>).data;
}

export async function setActiveClinic(clinicId: string): Promise<void> {
  await SecureStore.setItemAsync(CLINIC_KEY, clinicId);
}

export const api = {
  get: <T>(path: string, options: RequestOptions = {}) => request<T>(path, options),
  post: <T>(path: string, body?: unknown, options: RequestOptions = {}) =>
    request<T>(path, { ...options, method: 'POST', ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }),
  patch: <T>(path: string, body?: unknown, options: RequestOptions = {}) =>
    request<T>(path, { ...options, method: 'PATCH', ...(body !== undefined ? { body: JSON.stringify(body) } : {}) }),
};
