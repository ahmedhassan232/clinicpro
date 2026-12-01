'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, ApiError } from '@/lib/api';

export interface InsuranceState {
  error?: string;
  success?: string;
}

export async function createInsuranceCompanyAction(_prev: InsuranceState, formData: FormData): Promise<InsuranceState> {
  const name = String(formData.get('name') ?? '').trim();
  const nameAr = String(formData.get('nameAr') ?? '').trim();
  const contactPerson = String(formData.get('contactPerson') ?? '').trim();
  const phone = String(formData.get('phone') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();

  if (name.length < 2) return { error: 'اسم شركة التأمين مطلوب.' };

  try {
    await apiFetch('/insurance/companies', {
      method: 'POST',
      body: {
        name,
        ...(nameAr ? { nameAr } : {}),
        ...(contactPerson ? { contactPerson } : {}),
        ...(phone ? { phone } : {}),
        ...(email ? { email } : {}),
      },
    });
    revalidatePath('/insurance');
    return { success: 'تم إضافة شركة التأمين.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إضافة شركة التأمين.' };
  }
}

export async function createInsurancePlanAction(_prev: InsuranceState, formData: FormData): Promise<InsuranceState> {
  const companyId = String(formData.get('companyId') ?? '').trim();
  const name = String(formData.get('name') ?? '').trim();
  const coveragePercent = Number(String(formData.get('coveragePercent') ?? '0'));

  if (!companyId) return { error: 'اختر شركة التأمين.' };
  if (name.length < 2) return { error: 'اسم الخطة مطلوب.' };
  if (!Number.isFinite(coveragePercent) || coveragePercent < 0 || coveragePercent > 100) {
    return { error: 'نسبة التغطية يجب أن تكون بين 0 و 100.' };
  }

  try {
    await apiFetch('/insurance/plans', {
      method: 'POST',
      body: { companyId, name, coveragePercent },
    });
    revalidatePath('/insurance');
    return { success: 'تم إضافة خطة التأمين.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إضافة خطة التأمين.' };
  }
}

export async function assignPatientInsuranceAction(_prev: InsuranceState, formData: FormData): Promise<InsuranceState> {
  const patientId = String(formData.get('patientId') ?? '').trim();
  const planId = String(formData.get('planId') ?? '').trim();
  const membershipNumber = String(formData.get('membershipNumber') ?? '').trim();
  const coverageStart = String(formData.get('coverageStart') ?? '').trim();
  const coverageEnd = String(formData.get('coverageEnd') ?? '').trim();

  if (!patientId) return { error: 'اختر المريض.' };
  if (membershipNumber.length < 2) return { error: 'رقم العضوية مطلوب.' };

  try {
    await apiFetch('/insurance/policies', {
      method: 'POST',
      body: {
        patientId,
        ...(planId ? { planId } : {}),
        membershipNumber,
        ...(coverageStart ? { coverageStart } : {}),
        ...(coverageEnd ? { coverageEnd } : {}),
      },
    });
    revalidatePath('/insurance');
    return { success: 'تم ربط المريض بوثيقة التأمين.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر ربط المريض بالتأمين.' };
  }
}

export async function createInsuranceClaimAction(_prev: InsuranceState, formData: FormData): Promise<InsuranceState> {
  const companyId = String(formData.get('companyId') ?? '').trim();
  const patientId = String(formData.get('patientId') ?? '').trim();
  const invoiceId = String(formData.get('invoiceId') ?? '').trim();
  const amount = Number(String(formData.get('amount') ?? '0'));
  const notes = String(formData.get('notes') ?? '').trim();

  if (!companyId) return { error: 'اختر شركة التأمين.' };
  if (!Number.isFinite(amount) || amount <= 0) return { error: 'قيمة المطالبة غير صحيحة.' };

  try {
    await apiFetch('/insurance/claims', {
      method: 'POST',
      body: {
        companyId,
        ...(patientId ? { patientId } : {}),
        ...(invoiceId ? { invoiceId } : {}),
        amount,
        ...(notes ? { notes } : {}),
      },
    });
    revalidatePath('/insurance');
    return { success: 'تم إنشاء المطالبة التأمينية.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إنشاء المطالبة.' };
  }
}

export async function updateInsuranceClaimStatusAction(formData: FormData): Promise<void> {
  const claimId = String(formData.get('claimId') ?? '').trim();
  const status = String(formData.get('status') ?? '').trim();
  if (!claimId || !status) return;
  try {
    await apiFetch(`/insurance/claims/${claimId}`, {
      method: 'PATCH',
      body: { status },
    });
  } catch {
    // Revalidate regardless so UI reflects current server state
  }
  revalidatePath('/insurance');
}
