'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { clearSession, setAccessToken, setActiveClinic } from '@/lib/session';

export interface AuthActionState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const registerSchema = z.object({
  fullName: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(10),
  phone: z.string().regex(/^01[0-9]{9}$/),
  clinicName: z.string().min(3).optional(),
});

interface LoginResult {
  accessToken: string;
  expiresIn: number;
  user: { id: string; email: string; fullName: string };
  tenant: { clinicId: string | null; roles?: string[]; isPlatformAdmin?: boolean } | null;
}

export async function loginAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get('email') ?? '').trim(),
    password: String(formData.get('password') ?? ''),
  });
  if (!parsed.success) {
    return { error: 'بيانات الدخول غير صحيحة. تحقق من البريد وكلمة المرور (8 أحرف على الأقل).' };
  }

  let destination = '/dashboard';
  try {
    const result = await apiFetch<LoginResult>('/auth/login', {
      method: 'POST',
      body: parsed.data,
      anonymous: true,
      scoped: false,
    });
    setAccessToken(result.accessToken, Math.max(result.expiresIn ?? 900, 60));
    const clinicId = result.tenant?.clinicId;
    if (clinicId) {
      setActiveClinic(clinicId);
    } else if (result.tenant?.isPlatformAdmin || result.tenant?.roles?.includes('super_admin')) {
      destination = '/admin';
    } else if (result.tenant?.roles?.includes('patient')) {
      destination = '/portal';
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'تعذر تسجيل الدخول.';
    return { error: message };
  }
  redirect(destination);
}

export async function registerAction(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
  const parsed = registerSchema.safeParse({
    fullName: String(formData.get('fullName') ?? '').trim(),
    email: String(formData.get('email') ?? '').trim(),
    password: String(formData.get('password') ?? ''),
    phone: String(formData.get('phone') ?? '').trim(),
    clinicName: String(formData.get('clinicName') ?? '').trim() || undefined,
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === 'string') fieldErrors[key] = issue.message;
    }
    return { error: 'تحقق من البيانات المدخلة.', fieldErrors };
  }

  let accessToken: string;
  let expiresIn = 900;
  try {
    const registered = await apiFetch<LoginResult>('/auth/register', {
      method: 'POST',
      body: {
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        password: parsed.data.password,
        phone: parsed.data.phone,
      },
      anonymous: true,
      scoped: false,
    });
    accessToken = registered.accessToken;
    expiresIn = registered.expiresIn ?? 900;
    setAccessToken(accessToken, Math.max(expiresIn, 60));

    if (parsed.data.clinicName) {
      const clinic = await apiFetch<{ id: string }>('/clinics', {
        method: 'POST',
        scoped: false,
        body: {
          name: parsed.data.clinicName,
          phone: parsed.data.phone,
        },
      });
      setActiveClinic(clinic.id);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'تعذر إنشاء الحساب.';
    return { error: message };
  }
  redirect(parsed.data.clinicName ? '/dashboard' : '/clinics/new');
}

export async function logoutAction(): Promise<void> {
  try {
    await apiFetch('/auth/logout', { method: 'POST', body: {} });
  } catch {
    // Session may already be gone — clear cookies regardless.
  }
  clearSession();
  redirect('/login');
}
