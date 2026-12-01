'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';

export interface PortalState {
  error?: string;
  success?: string;
}

export async function linkPatientFileAction(_prev: PortalState, formData: FormData): Promise<PortalState> {
  const mrn = String(formData.get('mrn') ?? '').trim();
  const phone = String(formData.get('phone') ?? '').trim();

  if (mrn.length < 3) return { error: 'رقم الملف الطبي غير صحيح.' };
  if (!/^01[0-9]{9}$/.test(phone)) return { error: 'رقم الهاتف المصري يجب أن يكون 11 رقمًا يبدأ بـ 01.' };

  try {
    await apiFetch('/portal/link', {
      method: 'POST',
      scoped: false,
      body: { mrn, phone },
    });
    revalidatePath('/portal');
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر ربط الملف الطبي.' };
  }
  redirect('/portal');
}

export async function bookPortalAppointmentAction(formData: FormData): Promise<void> {
  const clinicId = String(formData.get('clinicId') ?? '').trim();
  const doctorId = String(formData.get('doctorId') ?? '').trim();
  const startsAt = String(formData.get('startsAt') ?? '').trim();
  const endsAt = String(formData.get('endsAt') ?? '').trim();
  const reason = String(formData.get('reason') ?? '').trim();

  if (!clinicId || !doctorId || !startsAt || !endsAt) return;

  await apiFetch('/portal/appointments', {
    method: 'POST',
    scoped: false,
    body: {
      clinicId,
      doctorId,
      startsAt,
      endsAt,
      ...(reason ? { reason } : {}),
    },
  });
  revalidatePath('/portal');
  redirect('/portal');
}

export async function cancelPortalAppointmentAction(formData: FormData): Promise<void> {
  const appointmentId = String(formData.get('appointmentId') ?? '').trim();
  if (!appointmentId) return;
  try {
    await apiFetch(`/portal/appointments/${appointmentId}/cancel`, {
      method: 'POST',
      scoped: false,
      body: { reason: 'إلغاء من بوابة المريض' },
    });
  } catch {
    // Revalidate regardless
  }
  revalidatePath('/portal');
}
