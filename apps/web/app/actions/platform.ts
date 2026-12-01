'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, ApiError } from '@/lib/api';

export interface PlatformState {
  error?: string;
  success?: string;
}

const SUBSCRIPTION_STATUSES = ['TRIAL', 'ACTIVE', 'PAST_DUE', 'CANCELLED', 'EXPIRED'] as const;
const BILLING_CYCLES = ['MONTHLY', 'ANNUAL'] as const;
const PAYMENT_METHODS = ['CASH', 'BANK_TRANSFER', 'CARD', 'ONLINE', 'OTHER'] as const;

/**
 * Updates a clinic subscription (plan, status, billing cycle, period end).
 * The API re-validates the platform permission and writes an audit entry.
 */
export async function updateSubscriptionAction(_prev: PlatformState, formData: FormData): Promise<PlatformState> {
  const subscriptionId = String(formData.get('subscriptionId') ?? '');
  const planId = String(formData.get('planId') ?? '');
  const status = String(formData.get('status') ?? '');
  const billingCycle = String(formData.get('billingCycle') ?? '');
  const currentPeriodEnd = String(formData.get('currentPeriodEnd') ?? '');

  if (!subscriptionId) return { error: 'معرّف الاشتراك مطلوب.' };

  const body: Record<string, unknown> = {};
  if (planId) body.planId = planId;
  if (status && (SUBSCRIPTION_STATUSES as readonly string[]).includes(status)) body.status = status;
  if (billingCycle && (BILLING_CYCLES as readonly string[]).includes(billingCycle)) body.billingCycle = billingCycle;
  if (currentPeriodEnd) {
    const parsed = new Date(currentPeriodEnd);
    if (Number.isNaN(parsed.getTime())) return { error: 'تاريخ نهاية الفترة غير صحيح.' };
    body.currentPeriodEnd = parsed.toISOString();
  }
  if (Object.keys(body).length === 0) return { error: 'لم يتم اختيار أي تغيير.' };

  try {
    await apiFetch(`/admin/subscriptions/${subscriptionId}`, { method: 'PATCH', body, scoped: false });
    revalidatePath('/admin/subscriptions');
    revalidatePath('/admin');
    return { success: 'تم تحديث الاشتراك.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر تحديث الاشتراك.' };
  }
}

export async function createSubscriptionAction(_prev: PlatformState, formData: FormData): Promise<PlatformState> {
  const clinicId = String(formData.get('clinicId') ?? '').trim();
  const planId = String(formData.get('planId') ?? '').trim();
  if (!clinicId || !planId) return { error: 'اختر العيادة والباقة.' };
  try {
    await apiFetch('/admin/subscriptions', { method: 'POST', body: { clinicId, planId }, scoped: false });
    revalidatePath('/admin/subscriptions');
    return { success: 'تم إنشاء الاشتراك.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إنشاء الاشتراك.' };
  }
}

/**
 * Updates plan pricing/limits. Nothing about plans is hardcoded in the UI —
 * values are edited here and stored by the platform, not in source code.
 */
export async function updatePlanAction(_prev: PlatformState, formData: FormData): Promise<PlatformState> {
  const planId = String(formData.get('planId') ?? '');
  if (!planId) return { error: 'معرّف الباقة مطلوب.' };

  const numeric = (field: string): number | undefined => {
    const raw = String(formData.get(field) ?? '').trim();
    if (!raw) return undefined;
    const value = Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : undefined;
  };

  const body: Record<string, unknown> = {};
  const monthlyPrice = numeric('monthlyPrice');
  const annualPrice = numeric('annualPrice');
  const maxUsers = numeric('maxUsers');
  const maxBranches = numeric('maxBranches');
  const maxDoctors = numeric('maxDoctors');
  const storageMb = numeric('storageMb');
  if (monthlyPrice !== undefined) body.monthlyPrice = monthlyPrice;
  if (annualPrice !== undefined) body.annualPrice = annualPrice;
  if (maxUsers !== undefined) body.maxUsers = maxUsers;
  if (maxBranches !== undefined) body.maxBranches = maxBranches;
  if (maxDoctors !== undefined) body.maxDoctors = maxDoctors;
  if (storageMb !== undefined) body.storageMb = storageMb;

  const isActive = String(formData.get('isActive') ?? '');
  if (isActive === 'true' || isActive === 'false') body.isActive = isActive === 'true';

  if (Object.keys(body).length === 0) return { error: 'لم يتم إدخال أي قيمة.' };

  try {
    await apiFetch(`/admin/plans/${planId}`, { method: 'PATCH', body, scoped: false });
    revalidatePath('/admin/plans');
    revalidatePath('/pricing');
    return { success: 'تم تحديث الباقة.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر تحديث الباقة.' };
  }
}

/** Records a platform subscription payment (idempotency key supported). */
export async function recordPlatformPaymentAction(_prev: PlatformState, formData: FormData): Promise<PlatformState> {
  const subscriptionId = String(formData.get('subscriptionId') ?? '').trim();
  const amount = Number(String(formData.get('amount') ?? ''));
  const method = String(formData.get('method') ?? '');
  const reference = String(formData.get('reference') ?? '').trim();
  const idempotencyKey = String(formData.get('idempotencyKey') ?? '').trim();

  if (!subscriptionId) return { error: 'اختر الاشتراك.' };
  if (!Number.isFinite(amount) || amount <= 0) return { error: 'المبلغ غير صحيح.' };
  if (!(PAYMENT_METHODS as readonly string[]).includes(method)) return { error: 'طريقة الدفع غير صحيحة.' };

  try {
    await apiFetch('/admin/payments', {
      method: 'POST',
      scoped: false,
      body: {
        subscriptionId,
        amount,
        method,
        ...(reference ? { reference } : {}),
        ...(idempotencyKey ? { idempotencyKey } : {}),
      },
    });
    revalidatePath('/admin/payments');
    revalidatePath('/admin');
    return { success: 'تم تسجيل الدفعة.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر تسجيل الدفعة.' };
  }
}
