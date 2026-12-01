export type Locale = 'ar' | 'en';

const strings: Record<string, { ar: string; en: string }> = {
  appName: { ar: 'ClinicPro للأطباء', en: 'ClinicPro Doctor' },
  'auth.login': { ar: 'تسجيل الدخول', en: 'Sign in' },
  'auth.email': { ar: 'البريد الإلكتروني', en: 'Email' },
  'auth.password': { ar: 'كلمة المرور', en: 'Password' },
  'auth.logout': { ar: 'تسجيل الخروج', en: 'Sign out' },
  'tabs.today': { ar: 'مواعيد اليوم', en: 'Today' },
  'tabs.queue': { ar: 'قائمة الانتظار', en: 'Queue' },
  'tabs.profile': { ar: 'حسابي', en: 'Profile' },
  'today.empty': { ar: 'لا توجد مواعيد اليوم.', en: 'No appointments today.' },
  'today.mine': { ar: 'مواعيدي فقط', en: 'Only mine' },
  'today.all': { ar: 'كل الأطباء', en: 'All doctors' },
  'queue.empty': { ar: 'لا يوجد مرضى في الانتظار.', en: 'The queue is empty.' },
  'appt.checkIn': { ar: 'تسجيل الحضور', en: 'Check in' },
  'appt.startVisit': { ar: 'بدء الزيارة', en: 'Start visit' },
  'appt.complete': { ar: 'إنهاء الموعد', en: 'Complete' },
  'appt.cancel': { ar: 'إلغاء', en: 'Cancel' },
  'appt.patient': { ar: 'المريض', en: 'Patient' },
  'appt.reason': { ar: 'سبب الزيارة', en: 'Reason' },
  'appt.openRecord': { ar: 'فتح الملف الطبي', en: 'Open medical record' },
  'appt.newPrescription': { ar: 'وصفة جديدة', en: 'New prescription' },
  'record.title': { ar: 'الملف الطبي', en: 'Medical record' },
  'record.allergies': { ar: 'الحساسية', en: 'Allergies' },
  'record.chronic': { ar: 'الأمراض المزمنة', en: 'Chronic conditions' },
  'record.blood': { ar: 'فصيلة الدم', en: 'Blood type' },
  'record.encounters': { ar: 'الزيارات السابقة', en: 'Previous encounters' },
  'record.none': { ar: 'لا يوجد', en: 'None' },
  'rx.title': { ar: 'وصفة طبية', en: 'Prescription' },
  'rx.medication': { ar: 'اسم الدواء', en: 'Medication' },
  'rx.dosage': { ar: 'الجرعة', en: 'Dosage' },
  'rx.frequency': { ar: 'عدد المرات', en: 'Frequency' },
  'rx.duration': { ar: 'المدة', en: 'Duration' },
  'rx.addLine': { ar: 'إضافة دواء', en: 'Add medication' },
  'rx.save': { ar: 'حفظ الوصفة', en: 'Save prescription' },
  'rx.saved': { ar: 'تم حفظ الوصفة.', en: 'Prescription saved.' },
  'enc.title': { ar: 'زيارة جديدة', en: 'New encounter' },
  'enc.complaint': { ar: 'الشكوى الرئيسية', en: 'Chief complaint' },
  'enc.examination': { ar: 'نتائج الفحص', en: 'Examination findings' },
  'enc.plan': { ar: 'خطة العلاج', en: 'Treatment plan' },
  'enc.save': { ar: 'حفظ الزيارة', en: 'Save encounter' },
  'common.loading': { ar: 'جارٍ التحميل…', en: 'Loading…' },
  'common.error': { ar: 'حدث خطأ. حاول مرة أخرى.', en: 'Something went wrong. Please try again.' },
  'common.medicalDisclaimer': {
    ar: 'القرارات العلاجية والجرعات مسؤولية الطبيب المعالج — النظام لا يقدم تشخيصًا أو جرعات تلقائية.',
    en: 'Clinical decisions and dosages are the treating doctor’s responsibility — the system never suggests diagnoses or doses.',
  },
};

export function t(locale: Locale, key: string): string {
  const entry = strings[key];
  return entry ? entry[locale] : key;
}

export function formatTime(locale: Locale, value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Cairo',
  }).format(date);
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

/** Local (Africa/Cairo) calendar date as YYYY-MM-DD. */
export function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
}
