import { getLocale, t } from '@/lib/i18n';
import { apiFetch, apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateTime, formatMoney, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader, StatCard, TableWrap } from '@/components/ui';
import { ActionForm } from '@/components/action-form';
import {
  createInventoryItemAction,
  createPurchaseOrderAction,
  createSupplierAction,
  receivePurchaseOrderAction,
  recordInventoryMovementAction,
} from '@/app/actions/inventory';

interface InventoryItemRow {
  id: string;
  sku: string | null;
  name: string;
  nameAr: string | null;
  category: string | null;
  unit: string;
  minStock: number;
  currentStock: number;
}

interface MovementRow {
  id: string;
  type: string;
  quantity: number;
  reason: string | null;
  createdAt: string;
  item: { id: string; name: string; nameAr: string | null; unit: string };
}

interface SupplierRow {
  id: string;
  name: string;
  contactPerson: string | null;
  phone: string | null;
  _count?: { purchaseOrders: number };
}

interface PurchaseOrderRow {
  id: string;
  number: string;
  status: string;
  total: string;
  createdAt: string;
  supplier: { id: string; name: string } | null;
  items: Array<{ id: string; quantity: number; item: { name: string; unit: string } }>;
}

export default async function InventoryPage() {
  const locale = getLocale();
  const ar = locale === 'ar';

  let items: InventoryItemRow[] = [];
  let movements: MovementRow[] = [];
  let suppliers: SupplierRow[] = [];
  let orders: PurchaseOrderRow[] = [];
  let error: string | null = null;

  try {
    const [itemsRes, movementsRes, suppliersRes, ordersRes] = await Promise.all([
      apiFetchEnvelope<InventoryItemRow[]>('/inventory/items?pageSize=100'),
      apiFetchEnvelope<MovementRow[]>('/inventory/movements?pageSize=30'),
      apiFetch<SupplierRow[]>('/inventory/suppliers'),
      apiFetchEnvelope<PurchaseOrderRow[]>('/inventory/purchase-orders?pageSize=30'),
    ]);
    items = itemsRes.data;
    movements = movementsRes.data;
    suppliers = suppliersRes;
    orders = ordersRes.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  const lowStockItems = items.filter((item) => item.currentStock <= item.minStock);
  const lowStockCount = lowStockItems.length;
  const openOrdersCount = orders.filter((order) => order.status === 'ORDERED' || order.status === 'DRAFT').length;

  const itemOptions = items.map((item) => ({
    value: item.id,
    label: `${ar && item.nameAr ? item.nameAr : item.name} (${item.currentStock} ${item.unit})`,
  }));

  const supplierOptions = suppliers.map((s) => ({
    value: s.id,
    label: s.name,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumb={ar ? 'الرئيسية › الرعاية الطبية › المخزون والأدوية' : 'Home › Clinical › Inventory'}
        title={ar ? 'إدارة الأدوية والمخزون' : t(locale, 'nav.inventory')}
        subtitle={ar ? 'إدارة الأدوية والمستلزمات الطبية والموردين وأوامر الشراء' : 'Manage medications, medical supplies, suppliers and purchase orders'}
      />
      <ErrorNote message={error ?? undefined} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={ar ? 'إجمالي الأصناف' : 'Total items'} value={String(items.length)} tone="brand" />
        <StatCard label={ar ? 'نواقص المخزون' : 'Low stock alerts'} value={String(lowStockCount)} tone={lowStockCount > 0 ? 'rose' : 'emerald'} />
        <StatCard label={ar ? 'الموردون' : 'Suppliers'} value={String(suppliers.length)} tone="slate" />
        <StatCard label={ar ? 'أوامر شراء مفتوحة' : 'Open purchase orders'} value={String(openOrdersCount)} tone="amber" />
      </div>

      {lowStockItems.length > 0 ? (
        <Card title={ar ? `تنبيهات المخزون (${lowStockItems.length} أصناف تحتاج إعادة طلب)` : `Low Stock Alerts (${lowStockItems.length})`}>
          <TableWrap>
            <table className="table">
              <thead>
                <tr>
                  <th className="w-10">#</th>
                  <th>{ar ? 'الصنف' : 'Item'}</th>
                  <th>{ar ? 'الكمية الحالية' : 'Current Stock'}</th>
                  <th>{ar ? 'الحد الأدنى' : 'Min Stock'}</th>
                  <th>{t(locale, 'common.status')}</th>
                </tr>
              </thead>
              <tbody>
                {lowStockItems.map((item, idx) => (
                  <tr key={item.id} className="bg-rose-50/30">
                    <td className="text-xs text-slate-400">{idx + 1}</td>
                    <td className="font-semibold text-ink-900">{ar && item.nameAr ? item.nameAr : item.name}</td>
                    <td className="font-bold text-rose-600">{item.currentStock} {item.unit}</td>
                    <td className="text-slate-600">{item.minStock} {item.unit}</td>
                    <td>
                      <span className="badge-danger">{ar ? 'يحتاج طلب' : 'Reorder needed'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </Card>
      ) : null}

      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <Card title={ar ? 'الأصناف والأرصدة الحالية' : 'Inventory items'}>
              {items.length === 0 ? (
                <EmptyState message={t(locale, 'common.empty')} />
              ) : (
                <TableWrap>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>SKU</th>
                        <th>{t(locale, 'common.name')}</th>
                        <th>{ar ? 'التصنيف' : 'Category'}</th>
                        <th>{ar ? 'الرصيد' : 'Stock'}</th>
                        <th>{ar ? 'الحد الأدنى' : 'Min'}</th>
                        <th>{t(locale, 'common.status')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item) => {
                        const isLow = item.currentStock <= item.minStock;
                        return (
                          <tr key={item.id}>
                            <td dir="ltr" className="text-start font-mono text-xs">{item.sku ?? '-'}</td>
                            <td className="font-medium text-ink-900">{ar && item.nameAr ? item.nameAr : item.name}</td>
                            <td>{item.category ?? '-'}</td>
                            <td className="font-semibold">
                              {item.currentStock} {item.unit}
                            </td>
                            <td>{item.minStock}</td>
                            <td>
                              <span className={isLow ? 'badge-danger' : 'badge-success'}>
                                {isLow ? (ar ? 'منخفض' : 'Low') : ar ? 'متوفر' : 'In stock'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </TableWrap>
              )}
            </Card>
          </div>

          <div className="space-y-6">
            <Card title={ar ? 'إضافة صنف جديد' : 'Add inventory item'}>
              <ActionForm
                action={createInventoryItemAction}
                columns={1}
                submitLabel={t(locale, 'common.create')}
                fields={[
                  { name: 'name', label: ar ? 'الاسم (EN)' : 'Item name', required: true },
                  { name: 'nameAr', label: ar ? 'الاسم (عربي)' : 'Arabic name' },
                  { name: 'sku', label: 'SKU', dir: 'ltr' },
                  { name: 'category', label: ar ? 'التصنيف' : 'Category' },
                  { name: 'unit', label: ar ? 'الوحدة' : 'Unit', defaultValue: 'علبة' },
                  { name: 'minStock', label: ar ? 'الحد الأدنى للتنبيه' : 'Min stock', type: 'number', min: 0, defaultValue: '5' },
                  { name: 'initialStock', label: ar ? 'الرصيد الافتتاحي' : 'Initial stock', type: 'number', min: 0, defaultValue: '0' },
                ]}
              />
            </Card>

            <Card title={ar ? 'حركة مخزون (وارد / منصرف)' : 'Stock movement'}>
              <ActionForm
                action={recordInventoryMovementAction}
                columns={1}
                submitLabel={t(locale, 'common.save')}
                fields={[
                  { name: 'itemId', label: ar ? 'الصنف' : 'Item', type: 'select', options: itemOptions, required: true },
                  {
                    name: 'type',
                    label: ar ? 'نوع الحركة' : 'Type',
                    type: 'select',
                    required: true,
                    defaultValue: 'IN',
                    options: [
                      { value: 'IN', label: ar ? 'إضافة للمخزون (وارد)' : 'Stock in' },
                      { value: 'OUT', label: ar ? 'صرف من المخزون (منصرف)' : 'Stock out' },
                      { value: 'ADJUSTMENT', label: ar ? 'تعديل الجرد للرصيد الجديد' : 'Adjust exact stock' },
                    ],
                  },
                  { name: 'quantity', label: ar ? 'الكمية' : 'Quantity', type: 'number', min: 0, required: true },
                  { name: 'batchNumber', label: ar ? 'رقم التشغيلة (اختياري)' : 'Batch #', dir: 'ltr' },
                  { name: 'expiryDate', label: ar ? 'تاريخ الصلاحية (اختياري)' : 'Expiry date', type: 'date' },
                  { name: 'reason', label: ar ? 'السبب / الملاحظات' : 'Reason' },
                ]}
              />
            </Card>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <Card title={ar ? 'أوامر الشراء' : 'Purchase orders'}>
              {orders.length === 0 ? (
                <EmptyState message={t(locale, 'common.empty')} />
              ) : (
                <TableWrap>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>{ar ? 'رقم الأمر' : 'PO #'}</th>
                        <th>{ar ? 'المورد' : 'Supplier'}</th>
                        <th>{ar ? 'الأصناف' : 'Items'}</th>
                        <th>{t(locale, 'common.total')}</th>
                        <th>{t(locale, 'common.status')}</th>
                        <th>{t(locale, 'common.actions')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => (
                        <tr key={order.id}>
                          <td dir="ltr" className="text-start font-mono text-xs">{order.number}</td>
                          <td>{order.supplier?.name ?? '-'}</td>
                          <td>
                            {order.items.map((line) => `${line.item.name} × ${line.quantity}`).join('، ')}
                          </td>
                          <td className="font-semibold">{formatMoney(order.total, locale)}</td>
                          <td>
                            <span className={statusTone(order.status)}>{statusLabel(order.status, locale)}</span>
                          </td>
                          <td>
                            {order.status !== 'RECEIVED' && order.status !== 'CANCELLED' ? (
                              <form action={receivePurchaseOrderAction}>
                                <input type="hidden" name="orderId" value={order.id} />
                                <button type="submit" className="btn-primary btn-sm">
                                  {ar ? 'استلام وإضافة للمخزون' : 'Receive into stock'}
                                </button>
                              </form>
                            ) : (
                              '-'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              )}
            </Card>

            <Card title={ar ? 'سجل حركات المخزون الأخيرة' : 'Recent stock movements'}>
              {movements.length === 0 ? (
                <EmptyState message={t(locale, 'common.empty')} />
              ) : (
                <TableWrap>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>{t(locale, 'common.date')}</th>
                        <th>{ar ? 'الصنف' : 'Item'}</th>
                        <th>{ar ? 'النوع' : 'Type'}</th>
                        <th>{ar ? 'الكمية' : 'Qty'}</th>
                        <th>{ar ? 'السبب' : 'Reason'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movements.map((mov) => (
                        <tr key={mov.id}>
                          <td dir="ltr" className="whitespace-nowrap text-start">{formatDateTime(mov.createdAt, locale)}</td>
                          <td className="font-medium text-ink-900">{ar && mov.item.nameAr ? mov.item.nameAr : mov.item.name}</td>
                          <td>
                            <span className={mov.type === 'IN' ? 'badge-success' : mov.type === 'OUT' ? 'badge-warn' : 'badge-info'}>
                              {statusLabel(mov.type, locale)}
                            </span>
                          </td>
                          <td>
                            {mov.quantity} {mov.item.unit}
                          </td>
                          <td>{mov.reason ?? '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              )}
            </Card>
          </div>

          <div className="space-y-6">
            <Card title={ar ? 'أمر شراء جديد' : 'New purchase order'}>
              <ActionForm
                action={createPurchaseOrderAction}
                columns={1}
                submitLabel={t(locale, 'common.create')}
                fields={[
                  { name: 'supplierId', label: ar ? 'المورد' : 'Supplier', type: 'select', options: supplierOptions },
                  { name: 'itemId', label: ar ? 'الصنف' : 'Item', type: 'select', options: itemOptions, required: true },
                  { name: 'quantity', label: ar ? 'الكمية' : 'Quantity', type: 'number', min: 1, defaultValue: '10', required: true },
                  { name: 'unitPrice', label: ar ? 'سعر الوحدة' : 'Unit price', type: 'number', min: 0, step: '0.01', required: true },
                ]}
              />
            </Card>

            <Card title={ar ? 'إضافة مورد جديد' : 'Add supplier'}>
              <ActionForm
                action={createSupplierAction}
                columns={1}
                submitLabel={t(locale, 'common.create')}
                fields={[
                  { name: 'name', label: ar ? 'اسم المورد' : 'Supplier name', required: true },
                  { name: 'contactPerson', label: ar ? 'المسؤول' : 'Contact person' },
                  { name: 'phone', label: t(locale, 'common.phone'), dir: 'ltr' },
                  { name: 'email', label: t(locale, 'common.email'), type: 'email', dir: 'ltr' },
                  { name: 'address', label: ar ? 'العنوان' : 'Address' },
                ]}
              />
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
