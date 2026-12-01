/**
 * Lightweight i18n. Arabic is the default locale and drives RTL; English is LTR.
 * Server-readable via cookie so the first paint already has the right direction.
 */
import { cookies } from 'next/headers';

export type Locale = 'ar' | 'en';

export const LOCALE_COOKIE = 'clinicpro_locale';
export const DEFAULT_LOCALE: Locale = 'ar';

export function isLocale(value: string | undefined): value is Locale {
  return value === 'ar' || value === 'en';
}

export function getLocale(): Locale {
  const value = cookies().get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function dir(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

const ar = {
  appName: 'ClinicPro',
  tagline: 'نظام إدارة العيادات المتكامل',
  // nav
  'nav.dashboard': 'لوحة التحكم',
  'nav.reception': 'الاستقبال',
  'nav.appointments': 'المواعيد',
  'nav.patients': 'المرضى',
  'nav.encounters': 'الزيارات الطبية',
  'nav.prescriptions': 'الوصفات',
  'nav.lab': 'التحاليل والأشعة',
  'nav.doctors': 'الأطباء',
  'nav.services': 'الخدمات',
  'nav.inventory': 'المخزون',
  'nav.invoices': 'الفواتير',
  'nav.payments': 'المدفوعات',
  'nav.cashboxes': 'الخزينة',
  'nav.expenses': 'المصروفات',
  'nav.insurance': 'التأمين الطبي',
  'nav.reports': 'التقارير',
  'nav.branches': 'الفروع',
  'nav.staff': 'الموظفون',
  'nav.roles': 'الأدوار والصلاحيات',
  'nav.audit': 'سجل العمليات',
  'nav.subscription': 'الاشتراك',
  'nav.support': 'الدعم الفني',
  'nav.settings': 'الإعدادات',
  'nav.notifications': 'الإشعارات',
  'nav.admin': 'لوحة المنصة',
  'nav.section.clinic': 'العيادة',
  'nav.section.clinical': 'الرعاية الطبية',
  'nav.section.finance': 'المالية',
  'nav.section.admin': 'الإدارة',
  // common
  'common.logout': 'تسجيل الخروج',
  'common.save': 'حفظ',
  'common.create': 'إضافة',
  'common.search': 'بحث',
  'common.loading': 'جارٍ التحميل…',
  'common.empty': 'لا توجد بيانات لعرضها.',
  'common.error': 'حدث خطأ. حاول مرة أخرى.',
  'common.total': 'الإجمالي',
  'common.actions': 'إجراءات',
  'common.status': 'الحالة',
  'common.date': 'التاريخ',
  'common.time': 'الوقت',
  'common.amount': 'المبلغ',
  'common.name': 'الاسم',
  'common.phone': 'الهاتف',
  'common.email': 'البريد الإلكتروني',
  'common.notes': 'ملاحظات',
  'common.back': 'رجوع',
  'common.all': 'الكل',
  'common.language': 'اللغة',
  'common.currency': 'ج.م',
  // auth
  'auth.login': 'تسجيل الدخول',
  'auth.register': 'إنشاء حساب',
  'auth.email': 'البريد الإلكتروني',
  'auth.password': 'كلمة المرور',
  'auth.fullName': 'الاسم بالكامل',
  'auth.phone': 'رقم الهاتف',
  'auth.haveAccount': 'لديك حساب بالفعل؟',
  'auth.noAccount': 'ليس لديك حساب؟',
  'auth.welcomeBack': 'مرحبًا بعودتك',
  'auth.loginSubtitle': 'سجّل الدخول لإدارة عيادتك',
  'auth.createClinicTitle': 'أنشئ عيادتك الآن',
  'auth.createClinicSubtitle': 'حساب جديد يشمل فترة تجريبية مجانية',
  // dashboard
  'dashboard.title': 'لوحة التحكم',
  'dashboard.subtitle': 'نظرة سريعة على أداء العيادة',
  'dashboard.totalPatients': 'إجمالي المرضى',
  'dashboard.newPatients': 'مرضى جدد هذا الشهر',
  'dashboard.appointmentsToday': 'مواعيد اليوم',
  'dashboard.revenueToday': 'إيرادات اليوم',
  'dashboard.revenueMonth': 'إيرادات الشهر',
  'dashboard.outstanding': 'مبالغ مستحقة',
  'dashboard.expensesMonth': 'مصروفات الشهر',
  'dashboard.recentAppointments': 'أحدث المواعيد',
  // patients
  'patients.title': 'المرضى',
  'patients.subtitle': 'سجلات المرضى والملفات الطبية',
  'patients.new': 'مريض جديد',
  'patients.mrn': 'رقم الملف',
  'patients.gender': 'النوع',
  'patients.male': 'ذكر',
  'patients.female': 'أنثى',
  'patients.birthDate': 'تاريخ الميلاد',
  'patients.searchPlaceholder': 'ابحث بالاسم أو الهاتف أو رقم الملف',
  'patients.created': 'تم تسجيل المريض بنجاح.',
  'patients.details': 'ملف المريض',
  'patients.medicalRecords': 'السجل الطبي',
  // appointments
  'appointments.title': 'المواعيد',
  'appointments.subtitle': 'إدارة الحجوزات وقوائم الانتظار',
  'appointments.new': 'حجز موعد',
  'appointments.doctor': 'الطبيب',
  'appointments.patient': 'المريض',
  'appointments.start': 'وقت البدء',
  'appointments.ends': 'وقت الانتهاء',
  'appointments.checkIn': 'تسجيل حضور',
  'appointments.complete': 'إنهاء',
  'appointments.cancel': 'إلغاء',
  'appointments.created': 'تم حجز الموعد بنجاح.',
  'appointments.conflict': 'يوجد تعارض مع موعد آخر لنفس الطبيب.',
  // invoices
  'invoices.title': 'الفواتير',
  'invoices.subtitle': 'الفواتير والمدفوعات والاسترداد',
  'invoices.new': 'فاتورة جديدة',
  'invoices.number': 'رقم الفاتورة',
  'invoices.balance': 'المتبقي',
  'invoices.paid': 'المدفوع',
  'invoices.pay': 'تسجيل دفعة',
  'invoices.created': 'تم إنشاء الفاتورة.',
  'invoices.paidDone': 'تم تسجيل الدفعة.',
  'invoices.description': 'البيان',
  'invoices.quantity': 'الكمية',
  'invoices.unitPrice': 'سعر الوحدة',
  'invoices.taxRate': 'نسبة الضريبة %',
  'invoices.method': 'طريقة الدفع',
  'invoices.amount': 'المبلغ',
  // doctors
  'doctors.title': 'الأطباء',
  'doctors.new': 'إضافة طبيب',
  'doctors.fee': 'سعر الكشف',
  'doctors.duration': 'مدة الكشف (دقيقة)',
  // branches
  'branches.title': 'الفروع',
  'branches.new': 'إضافة فرع',
  'branches.address': 'العنوان',
  // staff
  'staff.title': 'الموظفون',
  'staff.new': 'إضافة موظف',
  'staff.role': 'الدور',
  'staff.passwordHint': 'كلمة المرور (للحسابات الجديدة)',
  // roles
  'roles.title': 'الأدوار والصلاحيات',
  'roles.permissions': 'الصلاحيات',
  // reports
  'reports.title': 'التقارير',
  'reports.attendance': 'نسبة الحضور',
  'reports.noShow': 'نسبة عدم الحضور',
  'reports.revenueByMethod': 'الإيرادات حسب طريقة الدفع',
  'reports.topDoctors': 'أداء الأطباء',
  'reports.branches': 'أداء الفروع',
  // audit
  'audit.title': 'سجل العمليات',
  'audit.subtitle': 'تتبع كل الإجراءات الحساسة داخل العيادة',
  'audit.action': 'الإجراء',
  'audit.entity': 'الكيان',
  'audit.actor': 'المستخدم',
  // settings/subscription
  'settings.title': 'الإعدادات',
  'settings.clinicInfo': 'بيانات العيادة',
  'settings.saved': 'تم حفظ الإعدادات.',
  'subscription.title': 'الاشتراك',
  'subscription.plan': 'الباقة',
  'subscription.periodEnd': 'نهاية الفترة',
  'subscription.limits': 'حدود الاستخدام',
  // public
  'landing.hero': 'أدر عيادتك باحتراف من مكان واحد',
  'landing.heroSub': 'مواعيد، ملفات طبية، فواتير، تقارير — كل ذلك بنظام آمن يدعم العربية والإنجليزية.',
  'landing.cta': 'ابدأ الآن',
  'landing.features': 'المميزات',
  'landing.pricing': 'الأسعار',
} as const;

type Key = keyof typeof ar;

const en: Record<Key, string> = {
  appName: 'ClinicPro',
  tagline: 'Complete clinic management system',
  'nav.dashboard': 'Dashboard',
  'nav.reception': 'Reception',
  'nav.appointments': 'Appointments',
  'nav.patients': 'Patients',
  'nav.encounters': 'Encounters',
  'nav.prescriptions': 'Prescriptions',
  'nav.lab': 'Lab & Imaging',
  'nav.doctors': 'Doctors',
  'nav.services': 'Services',
  'nav.inventory': 'Inventory',
  'nav.invoices': 'Invoices',
  'nav.payments': 'Payments',
  'nav.cashboxes': 'Cashboxes',
  'nav.expenses': 'Expenses',
  'nav.insurance': 'Insurance',
  'nav.reports': 'Reports',
  'nav.branches': 'Branches',
  'nav.staff': 'Staff',
  'nav.roles': 'Roles & Permissions',
  'nav.audit': 'Audit Logs',
  'nav.subscription': 'Subscription',
  'nav.support': 'Support',
  'nav.settings': 'Settings',
  'nav.notifications': 'Notifications',
  'nav.admin': 'Platform Admin',
  'nav.section.clinic': 'Clinic',
  'nav.section.clinical': 'Clinical',
  'nav.section.finance': 'Finance',
  'nav.section.admin': 'Administration',
  'common.logout': 'Sign out',
  'common.save': 'Save',
  'common.create': 'Create',
  'common.search': 'Search',
  'common.loading': 'Loading…',
  'common.empty': 'No data to display.',
  'common.error': 'Something went wrong. Please try again.',
  'common.total': 'Total',
  'common.actions': 'Actions',
  'common.status': 'Status',
  'common.date': 'Date',
  'common.time': 'Time',
  'common.amount': 'Amount',
  'common.name': 'Name',
  'common.phone': 'Phone',
  'common.email': 'Email',
  'common.notes': 'Notes',
  'common.back': 'Back',
  'common.all': 'All',
  'common.language': 'Language',
  'common.currency': 'EGP',
  'auth.login': 'Sign in',
  'auth.register': 'Create account',
  'auth.email': 'Email',
  'auth.password': 'Password',
  'auth.fullName': 'Full name',
  'auth.phone': 'Phone number',
  'auth.haveAccount': 'Already have an account?',
  'auth.noAccount': "Don't have an account?",
  'auth.welcomeBack': 'Welcome back',
  'auth.loginSubtitle': 'Sign in to manage your clinic',
  'auth.createClinicTitle': 'Create your clinic',
  'auth.createClinicSubtitle': 'New accounts include a free trial',
  'dashboard.title': 'Dashboard',
  'dashboard.subtitle': 'A quick look at your clinic performance',
  'dashboard.totalPatients': 'Total patients',
  'dashboard.newPatients': 'New patients this month',
  'dashboard.appointmentsToday': "Today's appointments",
  'dashboard.revenueToday': "Today's revenue",
  'dashboard.revenueMonth': 'Monthly revenue',
  'dashboard.outstanding': 'Outstanding balances',
  'dashboard.expensesMonth': 'Monthly expenses',
  'dashboard.recentAppointments': 'Recent appointments',
  'patients.title': 'Patients',
  'patients.subtitle': 'Patient records and medical files',
  'patients.new': 'New patient',
  'patients.mrn': 'MRN',
  'patients.gender': 'Gender',
  'patients.male': 'Male',
  'patients.female': 'Female',
  'patients.birthDate': 'Date of birth',
  'patients.searchPlaceholder': 'Search by name, phone or MRN',
  'patients.created': 'Patient registered successfully.',
  'patients.details': 'Patient profile',
  'patients.medicalRecords': 'Medical record',
  'appointments.title': 'Appointments',
  'appointments.subtitle': 'Manage bookings and waiting lists',
  'appointments.new': 'Book appointment',
  'appointments.doctor': 'Doctor',
  'appointments.patient': 'Patient',
  'appointments.start': 'Start time',
  'appointments.ends': 'End time',
  'appointments.checkIn': 'Check in',
  'appointments.complete': 'Complete',
  'appointments.cancel': 'Cancel',
  'appointments.created': 'Appointment booked successfully.',
  'appointments.conflict': 'This doctor already has an appointment at that time.',
  'invoices.title': 'Invoices',
  'invoices.subtitle': 'Invoices, payments and refunds',
  'invoices.new': 'New invoice',
  'invoices.number': 'Invoice #',
  'invoices.balance': 'Balance',
  'invoices.paid': 'Paid',
  'invoices.pay': 'Record payment',
  'invoices.created': 'Invoice created.',
  'invoices.paidDone': 'Payment recorded.',
  'invoices.description': 'Description',
  'invoices.quantity': 'Qty',
  'invoices.unitPrice': 'Unit price',
  'invoices.taxRate': 'Tax rate %',
  'invoices.method': 'Payment method',
  'invoices.amount': 'Amount',
  'doctors.title': 'Doctors',
  'doctors.new': 'Add doctor',
  'doctors.fee': 'Consultation fee',
  'doctors.duration': 'Consultation minutes',
  'branches.title': 'Branches',
  'branches.new': 'Add branch',
  'branches.address': 'Address',
  'staff.title': 'Staff',
  'staff.new': 'Add staff member',
  'staff.role': 'Role',
  'staff.passwordHint': 'Password (for new accounts)',
  'roles.title': 'Roles & Permissions',
  'roles.permissions': 'Permissions',
  'reports.title': 'Reports',
  'reports.attendance': 'Attendance rate',
  'reports.noShow': 'No-show rate',
  'reports.revenueByMethod': 'Revenue by payment method',
  'reports.topDoctors': 'Doctor performance',
  'reports.branches': 'Branch performance',
  'audit.title': 'Audit Logs',
  'audit.subtitle': 'Every sensitive action inside the clinic is tracked',
  'audit.action': 'Action',
  'audit.entity': 'Entity',
  'audit.actor': 'User',
  'settings.title': 'Settings',
  'settings.clinicInfo': 'Clinic information',
  'settings.saved': 'Settings saved.',
  'subscription.title': 'Subscription',
  'subscription.plan': 'Plan',
  'subscription.periodEnd': 'Period end',
  'subscription.limits': 'Usage limits',
  'landing.hero': 'Run your clinic professionally from one place',
  'landing.heroSub': 'Appointments, medical records, invoices, reports — secure and bilingual.',
  'landing.cta': 'Get started',
  'landing.features': 'Features',
  'landing.pricing': 'Pricing',
};

const dictionaries: Record<Locale, Record<Key, string>> = { ar, en };

export function t(locale: Locale, key: Key): string {
  return dictionaries[locale][key] ?? dictionaries.ar[key] ?? key;
}

export function getTranslator(locale: Locale) {
  return (key: Key): string => t(locale, key);
}

export type TranslationKey = Key;

/** Locale-aware formatting for EGP currency and Africa/Cairo dates. */
export function formatCurrency(locale: Locale, value: string | number): string {
  const num = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(num)) return '-';
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-EG', {
    style: 'currency',
    currency: 'EGP',
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDateTime(locale: Locale, value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Cairo',
  }).format(date);
}

export function formatDate(locale: Locale, value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    dateStyle: 'medium',
    timeZone: 'Africa/Cairo',
  }).format(date);
}
