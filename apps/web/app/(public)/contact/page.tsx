import { getLocale } from '@/lib/i18n';

export default function ContactPage() {
  const ar = getLocale() === 'ar';
  return (
    <section className="mx-auto w-full max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-extrabold text-ink-900">{ar ? 'تواصل معنا' : 'Contact us'}</h1>
      <p className="mt-4 text-ink-700">
        {ar
          ? 'أصحاب العيادات الحاليون يمكنهم فتح تذكرة دعم من داخل لوحة التحكم (الدعم ← تذكرة جديدة) للحصول على متابعة موثقة.'
          : 'Existing clinics can open a support ticket from inside the dashboard (Support → New ticket) for tracked assistance.'}
      </p>
      <div className="card mt-8 space-y-3 p-6 text-sm text-ink-700">
        <p>
          {ar ? 'البريد الإلكتروني:' : 'Email:'}{' '}
          <a href="mailto:support@clinicpro.app" className="font-semibold text-brand-700" dir="ltr">
            support@clinicpro.app
          </a>
        </p>
        <p>
          {ar ? 'الموقع:' : 'Location:'} {ar ? 'القاهرة، مصر' : 'Cairo, Egypt'}
        </p>
        <p className="text-xs text-slate-500">
          {ar
            ? 'بيانات التواصل أعلاه قابلة للتعديل عبر متغيرات البيئة قبل الإطلاق التجاري.'
            : 'Contact details above are configurable via environment settings before commercial launch.'}
        </p>
      </div>
    </section>
  );
}
