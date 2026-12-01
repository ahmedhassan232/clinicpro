'use server';

import { redirect } from 'next/navigation';
import { apiFetch, ApiError } from '@/lib/api';
import { setActiveClinic } from '@/lib/session';

export interface ClinicState {
  error?: string;
  success?: string;
}

export async function createClinicAction(_prev: ClinicState, formData: FormData): Promise<ClinicState> {
  const name = String(formData.get('name') ?? '').trim();
  if (name.length < 3) return { error: 'اسم العيادة قصير جدًا.' };

  const phone = String(formData.get('phone') ?? '').trim();
  const city = String(formData.get('city') ?? '').trim();
  const governorate = String(formData.get('governorate') ?? '').trim();
  const address = String(formData.get('address') ?? '').trim();

  try {
    const clinic = await apiFetch<{ id: string }>('/clinics', {
      method: 'POST',
      scoped: false,
      body: {
        name,
        ...(phone ? { phone } : {}),
        ...(city ? { city } : {}),
        ...(governorate ? { governorate } : {}),
        ...(address ? { address } : {}),
      },
    });
    setActiveClinic(clinic.id);
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إنشاء العيادة.' };
  }
  redirect('/dashboard');
}
