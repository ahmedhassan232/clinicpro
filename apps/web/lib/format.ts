/** Formatting helpers usable from both server and client components. */
export function formatMoney(value: string | number | null | undefined, locale: 'ar' | 'en' = 'ar'): string {
  if (value === null || value === undefined || value === '') return '-';
  const num = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(num)) return '-';
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-EG', {
    style: 'currency',
    currency: 'EGP',
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDateTime(value: string | Date | null | undefined, locale: 'ar' | 'en' = 'ar'): string {
  if (!value) return '-';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Cairo',
  }).format(date);
}

export function formatDateOnly(value: string | Date | null | undefined, locale: 'ar' | 'en' = 'ar'): string {
  if (!value) return '-';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeZone: 'Africa/Cairo',
  }).format(date);
}

export function formatTimeOnly(value: string | Date | null | undefined, locale: 'ar' | 'en' = 'ar'): string {
  if (!value) return '-';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Cairo',
  }).format(date);
}

export function formatRelativeTime(value: string | Date | null | undefined, locale: 'ar' | 'en' = 'ar'): string {
  if (!value) return '-';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '-';
  const diffMin = Math.round((date.getTime() - Date.now()) / 60_000);
  const absMin = Math.abs(diffMin);
  const rtf = new Intl.RelativeTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', { numeric: 'auto' });
  if (absMin < 60) return rtf.format(diffMin, 'minute');
  const diffHours = Math.round(diffMin / 60);
  if (Math.abs(diffHours) < 24) return rtf.format(diffHours, 'hour');
  const diffDays = Math.round(diffHours / 24);
  return rtf.format(diffDays, 'day');
}

export function getInitials(name: string | null | undefined): string {
  if (!name) return '؟';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '؟';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

const AR_STATUS: Record<string, string> = {
  PENDING: 'قيد الانتظار',
  CONFIRMED: 'مؤكد',
  CHECKED_IN: 'تم الحضور',
  IN_PROGRESS: 'قيد الكشف',
  COMPLETED: 'مكتمل',
  CANCELLED: 'ملغي',
  NO_SHOW: 'لم يحضر',
  ISSUED: 'صادرة',
  PARTIALLY_PAID: 'مدفوعة جزئيًا',
  PAID: 'مدفوعة',
  REFUNDED: 'مستردة',
  DRAFT: 'مسودة',
  ACTIVE: 'نشط',
  TRIAL: 'تجريبي',
  EXPIRED: 'منتهي',
  SUSPENDED: 'موقوف',
  PAST_DUE: 'متأخر السداد',
  WAITING: 'في الانتظار',
  SENT: 'تم الإرسال',
  QUEUED: 'في قائمة الانتظار',
  FAILED: 'فشل',
  SUBMITTED: 'مقدمة',
  APPROVED: 'موافق عليها',
  REJECTED: 'مرفوضة',
  ORDERED: 'تم الطلب',
  RECEIVED: 'تم الاستلام',
  OPEN: 'مفتوحة',
  RESOLVED: 'تم الحل',
  CLOSED: 'مغلقة',
  IN: 'إضافة',
  OUT: 'صرف',
  ADJUSTMENT: 'تسوية',
};

const AR_ROLE: Record<string, string> = {
  clinic_owner: 'مالك العيادة',
  clinic_manager: 'مدير العيادة',
  branch_manager: 'مدير الفرع',
  doctor: 'طبيب',
  assistant_doctor: 'طبيب مساعد',
  receptionist: 'موظف استقبال',
  accountant: 'محاسب',
  nurse: 'ممرض',
  lab_technician: 'فني معمل',
  pharmacist: 'صيدلي',
  patient: 'مريض',
  super_admin: 'مدير المنصة',
  platform_support: 'دعم المنصة',
};

export function statusLabel(status: string | null | undefined, locale: 'ar' | 'en' = 'ar'): string {
  if (!status) return '-';
  if (locale === 'ar') return AR_STATUS[status] ?? status;
  return status
    .split('_')
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ');
}

export function roleLabel(role: string, locale: 'ar' | 'en' = 'ar'): string {
  if (locale === 'ar') return AR_ROLE[role] ?? role;
  return role
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function statusTone(status: string | null | undefined): string {
  switch (status) {
    case 'COMPLETED':
    case 'PAID':
    case 'ACTIVE':
    case 'SENT':
    case 'APPROVED':
    case 'RECEIVED':
    case 'RESOLVED':
      return 'badge-success';
    case 'PENDING':
    case 'PARTIALLY_PAID':
    case 'TRIAL':
    case 'WAITING':
    case 'CHECKED_IN':
    case 'QUEUED':
    case 'OPEN':
      return 'badge-warn';
    case 'CANCELLED':
    case 'NO_SHOW':
    case 'EXPIRED':
    case 'FAILED':
    case 'SUSPENDED':
    case 'REJECTED':
      return 'badge-danger';
    case 'CONFIRMED':
    case 'ISSUED':
    case 'IN_PROGRESS':
    case 'SUBMITTED':
    case 'ORDERED':
      return 'badge-info';
    default:
      return 'badge-muted';
  }
}
