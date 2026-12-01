'use server';

import { revalidatePath } from 'next/cache';
import { apiFetch, ApiError } from '@/lib/api';

export interface InventoryState {
  error?: string;
  success?: string;
}

export async function createInventoryItemAction(_prev: InventoryState, formData: FormData): Promise<InventoryState> {
  const name = String(formData.get('name') ?? '').trim();
  const nameAr = String(formData.get('nameAr') ?? '').trim();
  const sku = String(formData.get('sku') ?? '').trim();
  const category = String(formData.get('category') ?? '').trim();
  const unit = String(formData.get('unit') ?? '').trim() || 'piece';
  const minStock = Number(String(formData.get('minStock') ?? '0'));
  const initialStock = Number(String(formData.get('initialStock') ?? '0'));

  if (name.length < 2) return { error: 'اسم الصنف مطلوب.' };

  try {
    await apiFetch('/inventory/items', {
      method: 'POST',
      body: {
        name,
        ...(nameAr ? { nameAr } : {}),
        ...(sku ? { sku } : {}),
        ...(category ? { category } : {}),
        unit,
        minStock: Number.isFinite(minStock) && minStock >= 0 ? Math.floor(minStock) : 0,
        initialStock: Number.isFinite(initialStock) && initialStock >= 0 ? Math.floor(initialStock) : 0,
      },
    });
    revalidatePath('/inventory');
    return { success: 'تم إضافة الصنف إلى المخزون.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إضافة الصنف.' };
  }
}

export async function recordInventoryMovementAction(_prev: InventoryState, formData: FormData): Promise<InventoryState> {
  const itemId = String(formData.get('itemId') ?? '').trim();
  const type = String(formData.get('type') ?? 'IN').trim();
  const quantity = Number(String(formData.get('quantity') ?? '0'));
  const reason = String(formData.get('reason') ?? '').trim();
  const batchNumber = String(formData.get('batchNumber') ?? '').trim();
  const expiryDate = String(formData.get('expiryDate') ?? '').trim();

  if (!itemId) return { error: 'اختر الصنف.' };
  if (!Number.isFinite(quantity) || quantity < 0) return { error: 'الكمية غير صحيحة.' };

  try {
    await apiFetch('/inventory/movements', {
      method: 'POST',
      body: {
        itemId,
        type,
        quantity: Math.floor(quantity),
        ...(reason ? { reason } : {}),
        ...(batchNumber ? { batchNumber } : {}),
        ...(expiryDate ? { expiryDate } : {}),
      },
    });
    revalidatePath('/inventory');
    return { success: 'تم تسجيل حركة المخزون.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر تسجيل حركة المخزون.' };
  }
}

export async function createSupplierAction(_prev: InventoryState, formData: FormData): Promise<InventoryState> {
  const name = String(formData.get('name') ?? '').trim();
  const contactPerson = String(formData.get('contactPerson') ?? '').trim();
  const phone = String(formData.get('phone') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const address = String(formData.get('address') ?? '').trim();

  if (name.length < 2) return { error: 'اسم المورد مطلوب.' };

  try {
    await apiFetch('/inventory/suppliers', {
      method: 'POST',
      body: {
        name,
        ...(contactPerson ? { contactPerson } : {}),
        ...(phone ? { phone } : {}),
        ...(email ? { email } : {}),
        ...(address ? { address } : {}),
      },
    });
    revalidatePath('/inventory');
    return { success: 'تم إضافة المورد.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إضافة المورد.' };
  }
}

export async function createPurchaseOrderAction(_prev: InventoryState, formData: FormData): Promise<InventoryState> {
  const supplierId = String(formData.get('supplierId') ?? '').trim();
  const itemId = String(formData.get('itemId') ?? '').trim();
  const quantity = Number(String(formData.get('quantity') ?? '1'));
  const unitPrice = Number(String(formData.get('unitPrice') ?? '0'));

  if (!itemId) return { error: 'اختر الصنف.' };
  if (!Number.isFinite(quantity) || quantity < 1) return { error: 'الكمية يجب أن تكون 1 على الأقل.' };
  if (!Number.isFinite(unitPrice) || unitPrice < 0) return { error: 'سعر الوحدة غير صحيح.' };

  try {
    await apiFetch('/inventory/purchase-orders', {
      method: 'POST',
      body: {
        ...(supplierId ? { supplierId } : {}),
        items: [{ itemId, quantity: Math.floor(quantity), unitPrice }],
      },
    });
    revalidatePath('/inventory');
    return { success: 'تم إنشاء أمر الشراء.' };
  } catch (err) {
    return { error: err instanceof ApiError ? err.message : 'تعذر إنشاء أمر الشراء.' };
  }
}

export async function receivePurchaseOrderAction(formData: FormData): Promise<void> {
  const orderId = String(formData.get('orderId') ?? '').trim();
  if (!orderId) return;
  try {
    await apiFetch(`/inventory/purchase-orders/${orderId}/receive`, { method: 'POST', body: {} });
  } catch {
    // Revalidate regardless
  }
  revalidatePath('/inventory');
}
