/**
 * Minimal bilingual dictionary (Arabic default, RTL).
 * Keep strings here so the whole app can be translated without touching screens.
 */
export type Locale = 'ar' | 'en';

type Dict = Record<string, { ar: string; en: string }>;

export const strings: Dict = {
  appName: { ar: 'ClinicPro', en: 'ClinicPro' },
  'auth.login': { ar: 'تسجيل الدخول', en: 'Sign in' },
  'auth.register': { ar: 'حساب جديد', en: 'Create account' },
  'auth.email': { ar: 'البريد الإلكتروني', en: 'Email' },
  'auth.password': { ar: 'كلمة المرور', en: 'Password' },
  'auth.fullName': { ar: 'الاسم بالكامل', en: 'Full name' },
  'auth.phone': { ar: 'رقم الهاتف', en: 'Phone number' },
  'auth.logout': { ar: 'تسجيل الخروج', en: 'Sign out' },
  'auth.haveAccount': { ar: 'لدي حساب بالفعل', en: 'I already have an account' },
  'link.title': { ar: 'ربط ملفك الطبي', en: 'Link your medical record' },
  'link.subtitle': {
    ar: 'أدخل رقم الملف الطبي (MRN) ورقم الهاتف المسجل في العيادة.',
    en: 'Enter your medical record number (MRN) and the phone registered at the clinic.',
  },
  'link.mrn': { ar: 'رقم الملف الطبي', en: 'Medical record number' },
  'link.cta': { ar: 'ربط الملف', en: 'Link record' },
  'appointments.title': { ar: 'مواعيدي', en: 'My appointments' },
  'appointments.upcoming': { ar: 'القادمة', en: 'Upcoming' },
  'appointments.past': { ar: 'السابقة', en: 'Past' },
  'appointments.empty': { ar: 'لا توجد مواعيد.', en: 'No appointments.' },
  'appointments.book': { ar: 'حجز موعد', en: 'Book appointment' },
  'appointments.cancel': { ar: 'إلغاء الموعد', en: 'Cancel appointment' },
  'appointments.cancelled': { ar: 'تم إلغاء الموعد.', en: 'Appointment cancelled.' },
  'prescriptions.title': { ar: 'الوصفات الطبية', en: 'Prescriptions' },
  'prescriptions.empty': { ar: 'لا توجد وصفات.', en: 'No prescriptions.' },
  'invoices.title': { ar: 'فواتيري', en: 'My invoices' },
  'invoices.empty': { ar: 'لا توجد فواتير.', en: 'No invoices.' },
  'invoices.due': { ar: 'المتبقي', en: 'Due' },
  'profile.title': { ar: 'حسابي', en: 'My profile' },
  'profile.mrn': { ar: 'رقم الملف', en: 'MRN' },
  'profile.clinic': { ar: 'العيادة', en: 'Clinic' },
  'profile.language': { ar: 'اللغة', en: 'Language' },
  'book.title': { ar: 'حجز موعد جديد', en: 'Book a new appointment' },
  'book.doctor': { ar: 'الطبيب', en: 'Doctor' },
  'book.date': { ar: 'التاريخ (يوم/شهر/سنة)', en: 'Date (YYYY-MM-DD)' },
  'book.slot': { ar: 'الموعد المتاح', en: 'Available slot' },
  'book.noSlots': { ar: 'لا توجد مواعيد متاحة في هذا اليوم.', en: 'No slots available on this date.' },
  'book.confirm': { ar: 'تأكيد الحجز', en: 'Confirm booking' },
  'book.success': { ar: 'تم حجز الموعد بنجاح.', en: 'Appointment booked.' },
  'common.loading': { ar: 'جارٍ التحميل…', en: 'Loading…' },
  'common.error': { ar: 'حدث خطأ. حاول مرة أخرى.', en: 'Something went wrong. Please try again.' },
  'common.retry': { ar: 'إعادة المحاولة', en: 'Retry' },
  'common.currency': { ar: 'ج.م', en: 'EGP' },
};

export function t(locale: Locale, key: keyof typeof strings | string): string {
  const entry = strings[key];
  if (!entry) return String(key);
  return entry[locale];
}

export function isRtl(locale: Locale): boolean {
  return locale === 'ar';
}

export function formatDateTime(locale: Locale, value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Cairo',
  }).format(date);
}

export function formatMoney(locale: Locale, value: string | number): string {
  const amount = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(amount)) return '-';
  return `${new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-EG', { maximumFractionDigits: 2 }).format(amount)} ${t(locale, 'common.currency')}`;
}
