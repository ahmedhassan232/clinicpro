'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { apiFetch, ApiError } from '@/lib/api';

export interface FormState {
  error?: string;
  success?: string;
}

const patientSchema = z.object({
  fullName: z.string().min(3, 'الاسم قصير جدًا').max(160, 'الاسم طويل جدًا'),
  phone: z.string().regex(/^01[0-9]{9}$/, 'رقم هاتف مصري غير صحيح'),
  gender: z.enum(['MALE', 'FEMALE'], { message: 'اختر النوع' }),
  dateOfBirth: z.string().optional(),
  email: z.string().email('البريد الإلكتروني غير صحيح').optional().or(z.literal('')),
  nationalId: z.string().max(32, 'الرقم القومي طويل جدًا').optional(),
  address: z.string().max(500, 'العنوان طويل جدًا').optional(),
  notes: z.string().max(2000, 'الملاحظات طويلة جدًا').optional(),
});

export async function createPatientAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = patientSchema.safeParse({
    fullName: String(formData.get('fullName') ?? '').trim(),
    phone: String(formData.get('phone') ?? '').trim(),
    gender: String(formData.get('gender') ?? '').trim(),
    dateOfBirth: String(formData.get('dateOfBirth') ?? '').trim() || undefined,
    email: String(formData.get('email') ?? '').trim(),
    nationalId: String(formData.get('nationalId') ?? '').trim() || undefined,
    address: String(formData.get('address') ?? '').trim() || undefined,
    notes: String(formData.get('notes') ?? '').trim() || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'تحقق من البيانات المدخلة.' };
  }

  try {
    const created = await apiFetch<{ id: string }>('/patients', {
      method: 'POST',
      body: {
        fullName: parsed.data.fullName,
        phone: parsed.data.phone,
        gender: parsed.data.gender,
        ...(parsed.data.dateOfBirth ? { dateOfBirth: parsed.data.dateOfBirth } : {}),
        ...(parsed.data.email ? { email: parsed.data.email } : {}),
        ...(parsed.data.nationalId ? { nationalId: parsed.data.nationalId } : {}),
        ...(parsed.data.address ? { address: parsed.data.address } : {}),
        ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
      },
    });
    redirect(`/patients/${created.id}`);
  } catch (err) {
    if (err instanceof ApiError) return { error: err.message };
    throw err;
  }
}

export async function updatePatientAction(patientId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const payload: Record<string, string> = {};
  for (const key of ['fullName', 'phone', 'email', 'address', 'nationalId', 'notes']) {
    const value = String(formData.get(key) ?? '').trim();
    if (value) payload[key] = value;
  }
  try {
    await apiFetch(`/patients/${patientId}`, { method: 'PATCH', body: payload });
    return { success: 'تم تحديث بيانات المريض.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر تحديث البيانات.' };
  }
}
