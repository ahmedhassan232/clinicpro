import { getLocale } from '@/lib/i18n';

export default function TermsPage() {
  const ar = getLocale() === 'ar';
  return (
    <section className="mx-auto w-full max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-extrabold text-ink-900">{ar ? 'شروط الخدمة' : 'Terms of Service'}</h1>
      <div className="mt-6 space-y-4 text-sm leading-7 text-ink-700">
        <p>
          {ar
            ? 'ClinicPro نظام إداري وتوثيقي. لا يقدّم تشخيصًا طبيًا آليًا ولا يقرر جرعات أو يصف أدوية تلقائيًا، ويبقى القرار الطبي مسؤولية الطبيب المعالج.'
            : 'ClinicPro is an administrative documentation system. It does not provide automated diagnosis, decide dosages or prescribe automatically; clinical decisions remain the responsibility of the treating physician.'}
        </p>
        <p>
          {ar
            ? 'يلتزم العميل باستخدام النظام وفق القانون المصري وبالحصول على موافقات المرضى اللازمة لمعالجة بياناتهم.'
            : 'Customers must use the system in compliance with Egyptian law and obtain the required patient consents for processing their data.'}
        </p>
        <p>
          {ar
            ? 'تُحدد أسعار الاشتراك وحدود الاستخدام في الباقة المتفق عليها، وتُدار من لوحة إدارة المنصة.'
            : 'Subscription prices and usage limits are defined by the subscribed plan and managed from the platform admin dashboard.'}
        </p>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800">
          {ar
            ? 'ملاحظة: تخضع هذه الشروط للمراجعة القانونية قبل الإطلاق التجاري.'
            : 'Note: these terms are subject to legal review before commercial launch.'}
        </div>
      </div>
    </section>
  );
}
