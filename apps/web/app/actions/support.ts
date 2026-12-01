'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, ApiError } from '@/lib/api';

export interface SupportState {
  error?: string;
  success?: string;
}

export async function createSupportTicketAction(_prev: SupportState, formData: FormData): Promise<SupportState> {
  const subject = String(formData.get('subject') ?? '').trim();
  const category = String(formData.get('category') ?? '').trim();
  const priority = String(formData.get('priority') ?? 'MEDIUM').trim();
  const message = String(formData.get('message') ?? '').trim();

  if (subject.length < 3) return { error: 'عنوان التذكرة قصير جدًا.' };
  if (message.length < 3) return { error: 'تفاصيل المشكلة مطلوبة.' };

  try {
    await apiFetch('/support-tickets', {
      method: 'POST',
      body: {
        subject,
        ...(category ? { category } : {}),
        priority,
        message,
      },
    });
    revalidatePath('/support');
    return { success: 'تم إرسال تذكرة الدعم الفني.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إرسال التذكرة.' };
  }
}

export async function replyClinicTicketAction(formData: FormData): Promise<void> {
  const ticketId = String(formData.get('ticketId') ?? '').trim();
  const body = String(formData.get('body') ?? '').trim();
  if (!ticketId || !body) return;
  try {
    await apiFetch(`/support-tickets/${ticketId}/messages`, {
      method: 'POST',
      body: { body },
    });
  } catch {
    // Revalidate regardless
  }
  revalidatePath('/support');
}

export async function replyAdminTicketAction(formData: FormData): Promise<void> {
  const ticketId = String(formData.get('ticketId') ?? '').trim();
  const body = String(formData.get('body') ?? '').trim();
  if (!ticketId || !body) return;
  try {
    await apiFetch(`/admin/support-tickets/${ticketId}/messages`, {
      method: 'POST',
      scoped: false,
      body: { body },
    });
  } catch {
    // Revalidate regardless
  }
  revalidatePath('/admin/support');
}

export async function updateAdminTicketStatusAction(formData: FormData): Promise<void> {
  const ticketId = String(formData.get('ticketId') ?? '').trim();
  const status = String(formData.get('status') ?? '').trim();
  if (!ticketId || !status) return;
  try {
    await apiFetch(`/admin/support-tickets/${ticketId}`, {
      method: 'PATCH',
      scoped: false,
      body: { status },
    });
  } catch {
    // Revalidate regardless
  }
  revalidatePath('/admin/support');
}

export async function createAddonAction(_prev: SupportState, formData: FormData): Promise<SupportState> {
  const name = String(formData.get('name') ?? '').trim();
  const nameAr = String(formData.get('nameAr') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const monthlyPrice = Number(String(formData.get('monthlyPrice') ?? '0'));

  if (name.length < 2) return { error: 'اسم الإضافة مطلوب.' };
  if (!Number.isFinite(monthlyPrice) || monthlyPrice < 0) return { error: 'السعر الشهري غير صحيح.' };

  try {
    await apiFetch('/admin/addons', {
      method: 'POST',
      scoped: false,
      body: {
        name,
        ...(nameAr ? { nameAr } : {}),
        ...(description ? { description } : {}),
        monthlyPrice,
      },
    });
    revalidatePath('/admin/addons');
    return { success: 'تم إضافة الميزة المدفوعة.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إنشاء الإضافة.' };
  }
}

export async function attachSubscriptionAddonAction(_prev: SupportState, formData: FormData): Promise<SupportState> {
  const subscriptionId = String(formData.get('subscriptionId') ?? '').trim();
  const addonId = String(formData.get('addonId') ?? '').trim();
  const quantity = Number(String(formData.get('quantity') ?? '1'));

  if (!subscriptionId || !addonId) return { error: 'اختر الاشتراك والإضافة.' };
  if (!Number.isFinite(quantity) || quantity < 1) return { error: 'الكمية غير صحيحة.' };

  try {
    await apiFetch(`/admin/subscriptions/${subscriptionId}/addons`, {
      method: 'POST',
      scoped: false,
      body: { addonId, quantity: Math.floor(quantity) },
    });
    revalidatePath('/admin/addons');
    revalidatePath('/admin/subscriptions');
    return { success: 'تم ربط الإضافة بالاشتراك.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر ربط الإضافة.' };
  }
}
