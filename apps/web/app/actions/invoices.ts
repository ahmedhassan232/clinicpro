'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { apiFetch, ApiError } from '@/lib/api';

export interface InvoiceState {
  error?: string;
  success?: string;
  invoiceId?: string;
}

const createSchema = z.object({
  patientId: z.string().min(1, 'اختر المريض'),
  description: z.string().min(2, 'أدخل بيان الخدمة'),
  unitPrice: z.coerce.number().min(0.01, 'السعر غير صحيح'),
  quantity: z.coerce.number().int().min(1).default(1),
  taxRate: z.coerce.number().min(0).max(100).default(0),
  discount: z.coerce.number().min(0).default(0),
  branchId: z.string().optional(),
});

export async function createInvoiceAction(_prev: InvoiceState, formData: FormData): Promise<InvoiceState> {
  const parsed = createSchema.safeParse({
    patientId: String(formData.get('patientId') ?? ''),
    description: String(formData.get('description') ?? '').trim(),
    unitPrice: String(formData.get('unitPrice') ?? ''),
    quantity: String(formData.get('quantity') ?? '1'),
    taxRate: String(formData.get('taxRate') ?? '0'),
    discount: String(formData.get('discount') ?? '0'),
    branchId: String(formData.get('branchId') ?? '') || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'تحقق من البيانات.' };

  try {
    const invoice = await apiFetch<{ id: string }>('/invoices', {
      method: 'POST',
      body: {
        patientId: parsed.data.patientId,
        ...(parsed.data.branchId ? { branchId: parsed.data.branchId } : {}),
        taxRate: parsed.data.taxRate,
        discount: parsed.data.discount,
        items: [
          {
            description: parsed.data.description,
            quantity: parsed.data.quantity,
            unitPrice: parsed.data.unitPrice,
          },
        ],
      },
    });
    revalidatePath('/invoices');
    return { success: 'تم إنشاء الفاتورة بنجاح.', invoiceId: invoice.id };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إنشاء الفاتورة.' };
  }
}

const paymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.coerce.number().min(0.01, 'المبلغ غير صحيح'),
  method: z.enum(['CASH', 'BANK_TRANSFER', 'CARD', 'ONLINE', 'OTHER']),
  cashboxId: z.string().optional(),
});

export async function recordPaymentAction(_prev: InvoiceState, formData: FormData): Promise<InvoiceState> {
  const parsed = paymentSchema.safeParse({
    invoiceId: String(formData.get('invoiceId') ?? ''),
    amount: String(formData.get('amount') ?? ''),
    method: String(formData.get('method') ?? 'CASH'),
    cashboxId: String(formData.get('cashboxId') ?? '') || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'تحقق من بيانات الدفعة.' };

  try {
    await apiFetch('/payments', {
      method: 'POST',
      body: {
        invoiceId: parsed.data.invoiceId,
        amount: parsed.data.amount,
        method: parsed.data.method,
        ...(parsed.data.cashboxId ? { cashboxId: parsed.data.cashboxId } : {}),
        // Server-generated key: retrying the same form submission cannot double-charge.
        idempotencyKey: randomUUID(),
      },
    });
    revalidatePath('/invoices');
    revalidatePath('/payments');
    return { success: 'تم تسجيل الدفعة بنجاح.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر تسجيل الدفعة.' };
  }
}

export async function refundAction(_prev: InvoiceState, formData: FormData): Promise<InvoiceState> {
  const invoiceId = String(formData.get('invoiceId') ?? '');
  const amount = Number(String(formData.get('amount') ?? '0'));
  const reason = String(formData.get('reason') ?? '').trim();
  if (!invoiceId || !Number.isFinite(amount) || amount <= 0) return { error: 'بيانات الاسترداد غير صحيحة.' };
  try {
    await apiFetch('/refunds', { method: 'POST', body: { invoiceId, amount, reason } });
    revalidatePath('/invoices');
    return { success: 'تم تنفيذ الاسترداد.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر تنفيذ الاسترداد.' };
  }
}
