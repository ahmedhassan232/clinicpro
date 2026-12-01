'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, ApiError } from '@/lib/api';

export interface DirectoryState {
  error?: string;
  success?: string;
}

/** Branches */
export async function createBranchAction(_prev: DirectoryState, formData: FormData): Promise<DirectoryState> {
  const name = String(formData.get('name') ?? '').trim();
  const phone = String(formData.get('phone') ?? '').trim();
  const address = String(formData.get('address') ?? '').trim();
  if (name.length < 3) return { error: 'اسم الفرع قصير جدًا.' };
  try {
    await apiFetch('/branches', {
      method: 'POST',
      body: { name, ...(phone ? { phone } : {}), ...(address ? { address } : {}) },
    });
    revalidatePath('/branches');
    return { success: 'تم إضافة الفرع.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إضافة الفرع.' };
  }
}

/** Doctors */
export async function createDoctorAction(_prev: DirectoryState, formData: FormData): Promise<DirectoryState> {
  const fullName = String(formData.get('fullName') ?? '').trim();
  const phone = String(formData.get('phone') ?? '').trim();
  const fee = Number(String(formData.get('consultationFee') ?? '0'));
  const duration = Number(String(formData.get('durationMinutes') ?? '20'));
  if (fullName.length < 3) return { error: 'اسم الطبيب قصير جدًا.' };
  try {
    await apiFetch('/doctors', {
      method: 'POST',
      body: {
        fullName,
        ...(phone ? { phone } : {}),
        ...(Number.isFinite(fee) ? { consultationFee: fee } : {}),
        ...(Number.isFinite(duration) ? { durationMinutes: duration } : {}),
      },
    });
    revalidatePath('/doctors');
    return { success: 'تم إضافة الطبيب.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إضافة الطبيب.' };
  }
}

/** Staff */
export async function createStaffAction(_prev: DirectoryState, formData: FormData): Promise<DirectoryState> {
  const fullName = String(formData.get('fullName') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const phone = String(formData.get('phone') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const roleName = String(formData.get('roleName') ?? 'receptionist');
  if (fullName.length < 3) return { error: 'الاسم قصير جدًا.' };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: 'البريد الإلكتروني غير صحيح.' };
  if (password && password.length < 10) return { error: 'كلمة المرور يجب أن تكون 10 أحرف على الأقل.' };
  try {
    await apiFetch('/users', {
      method: 'POST',
      body: {
        fullName,
        email,
        roleName,
        ...(phone ? { phone } : {}),
        ...(password ? { password } : {}),
      },
    });
    revalidatePath('/staff');
    return { success: 'تم إضافة الموظف وتعيين الدور.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إضافة الموظف.' };
  }
}

/** Services */
export async function createServiceAction(_prev: DirectoryState, formData: FormData): Promise<DirectoryState> {
  const name = String(formData.get('name') ?? '').trim();
  const price = Number(String(formData.get('price') ?? '0'));
  const durationMinutes = Number(String(formData.get('durationMinutes') ?? '15'));
  if (name.length < 2) return { error: 'اسم الخدمة قصير جدًا.' };
  if (!Number.isFinite(price) || price < 0) return { error: 'السعر غير صحيح.' };
  try {
    await apiFetch('/services', { method: 'POST', body: { name, price, durationMinutes } });
    revalidatePath('/services');
    return { success: 'تم إضافة الخدمة.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إضافة الخدمة.' };
  }
}

/** Clinic settings */
export async function updateClinicAction(_prev: DirectoryState, formData: FormData): Promise<DirectoryState> {
  const clinicId = String(formData.get('clinicId') ?? '');
  const payload: Record<string, string> = {};
  for (const key of ['name', 'phone', 'email', 'address', 'governorate', 'city']) {
    const value = String(formData.get(key) ?? '').trim();
    if (value) payload[key] = value;
  }
  if (!clinicId) return { error: 'لم يتم تحديد العيادة.' };
  try {
    await apiFetch(`/clinics/${clinicId}`, { method: 'PATCH', body: payload });
    revalidatePath('/settings');
    return { success: 'تم حفظ الإعدادات.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر حفظ الإعدادات.' };
  }
}

/** Expenses */
export async function createExpenseAction(_prev: DirectoryState, formData: FormData): Promise<DirectoryState> {
  const category = String(formData.get('category') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const amount = Number(String(formData.get('amount') ?? '0'));
  const expenseDate = String(formData.get('expenseDate') ?? '').trim();
  if (!category || !description) return { error: 'أكمل بيانات المصروف.' };
  if (!Number.isFinite(amount) || amount <= 0) return { error: 'المبلغ غير صحيح.' };
  try {
    await apiFetch('/expenses', {
      method: 'POST',
      body: { category, description, amount, expenseDate: expenseDate ? new Date(expenseDate).toISOString() : new Date().toISOString() },
    });
    revalidatePath('/expenses');
    return { success: 'تم تسجيل المصروف.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر تسجيل المصروف.' };
  }
}
