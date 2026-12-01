import { getLocale } from '@/lib/i18n';

export default function FeaturesPage() {
  const ar = getLocale() === 'ar';
  const groups = ar
    ? [
        {
          title: 'الاستقبال والمواعيد',
          items: ['حجز سريع مع منع التعارض', 'شاشة استقبال لمواعيد اليوم', 'قوائم انتظار وتسجيل حضور', 'تسجيل مرضى جدد في ثوانٍ'],
        },
        {
          title: 'العمل الطبي',
          items: ['زيارات طبية كاملة', 'علامات حيوية وتشخيصات', 'وصفات قابلة للطباعة', 'طلبات تحاليل وأشعة ونتائجها'],
        },
        {
          title: 'المالية',
          items: ['فواتير بضريبة قابلة للتخصيص', 'مدفوعات جزئية واسترداد', 'خزائن ومصروفات', 'تقارير إيرادات وأداء'],
        },
        {
          title: 'الإدارة والأمان',
          items: ['أدوار وصلاحيات على مستوى الفرع', 'عزل كامل لبيانات كل عيادة', 'سجل عمليات لكل إجراء حساس', 'اشتراكات وباقات وحدود استخدام'],
        },
      ]
    : [
        { title: 'Reception & appointments', items: ['Fast booking with conflict prevention', "Today's reception view", 'Waiting lists and check-in', 'Quick patient registration'] },
        { title: 'Clinical work', items: ['Complete encounters', 'Vitals and diagnoses', 'Printable prescriptions', 'Lab and imaging orders with results'] },
        { title: 'Finance', items: ['Invoices with configurable tax', 'Partial payments and refunds', 'Cashboxes and expenses', 'Revenue and performance reports'] },
        { title: 'Admin & security', items: ['Branch-level roles and permissions', 'Strict per-clinic isolation', 'Audit log for sensitive actions', 'Plans, subscriptions and usage limits'] },
      ];

  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-16">
      <h1 className="text-3xl font-extrabold text-ink-900">{ar ? 'مميزات ClinicPro' : 'ClinicPro features'}</h1>
      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        {groups.map((group) => (
          <div key={group.title} className="card p-6">
            <h2 className="text-lg font-bold text-ink-900">{group.title}</h2>
            <ul className="mt-4 space-y-2 text-sm text-ink-700">
              {group.items.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="text-brand-600">✓</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
