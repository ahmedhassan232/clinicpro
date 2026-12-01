'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { apiFetch, ApiError } from '@/lib/api';

export interface AppointmentState {
  error?: string;
  success?: string;
}

const createSchema = z.object({
  patientId: z.string().min(1, 'اختر المريض'),
  doctorId: z.string().min(1, 'اختر الطبيب'),
  startsAt: z.string().min(1, 'حدد وقت البدء'),
  durationMinutes: z.coerce.number().int().min(5).max(240).default(20),
  branchId: z.string().optional(),
  reason: z.string().optional(),
});

export async function createAppointmentAction(_prev: AppointmentState, formData: FormData): Promise<AppointmentState> {
  const parsed = createSchema.safeParse({
    patientId: String(formData.get('patientId') ?? ''),
    doctorId: String(formData.get('doctorId') ?? ''),
    startsAt: String(formData.get('startsAt') ?? ''),
    durationMinutes: String(formData.get('durationMinutes') ?? '20'),
    branchId: String(formData.get('branchId') ?? '') || undefined,
    reason: String(formData.get('reason') ?? '').trim() || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'تحقق من البيانات المدخلة.' };
  }

  const startsAt = new Date(parsed.data.startsAt);
  if (Number.isNaN(startsAt.getTime())) return { error: 'وقت البدء غير صالح.' };
  const endsAt = new Date(startsAt.getTime() + parsed.data.durationMinutes * 60_000);

  try {
    await apiFetch('/appointments', {
      method: 'POST',
      body: {
        patientId: parsed.data.patientId,
        doctorId: parsed.data.doctorId,
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        ...(parsed.data.branchId ? { branchId: parsed.data.branchId } : {}),
        ...(parsed.data.reason ? { reason: parsed.data.reason } : {}),
      },
    });
    revalidatePath('/appointments');
    revalidatePath('/reception');
    return { success: 'تم حجز الموعد بنجاح.' };
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 409) return { error: 'هذا الطبيب لديه موعد آخر في نفس الوقت. اختر وقتًا مختلفًا.' };
      return { error: err.message };
    }
    return { error: 'تعذر حجز الموعد.' };
  }
}

export async function changeAppointmentStatusAction(
  appointmentId: string,
  action: 'check-in' | 'complete' | 'cancel' | 'confirm',
): Promise<void> {
  const endpoint =
    action === 'check-in'
      ? `/appointments/${appointmentId}/check-in`
      : action === 'complete'
        ? `/appointments/${appointmentId}/complete`
        : action === 'cancel'
          ? `/appointments/${appointmentId}/cancel`
          : `/appointments/${appointmentId}/status`;

  const body = action === 'confirm' ? { status: 'CONFIRMED' } : action === 'cancel' ? { notes: 'إلغاء من لوحة التحكم' } : {};
  await apiFetch(endpoint, { method: 'POST', body });
  revalidatePath('/appointments');
  revalidatePath('/reception');
}
