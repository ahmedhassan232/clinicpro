import { getLocale } from '@/lib/i18n';

export default function AboutPage() {
  const ar = getLocale() === 'ar';
  return (
    <section className="mx-auto w-full max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-extrabold text-ink-900">{ar ? 'من نحن' : 'About ClinicPro'}</h1>
      <p className="mt-4 text-ink-700">
        {ar
          ? 'ClinicPro منصة سحابية لإدارة العيادات والمراكز الطبية في مصر. بُنيت لتكون نظامًا إداريًا وتوثيقيًا آمنًا يساعد الفرق الطبية على تنظيم العمل دون تقديم أي تشخيص آلي أو توصيات علاجية.'
          : 'ClinicPro is a cloud platform for managing clinics and medical centers in Egypt. It is an administrative and documentation system that helps clinical teams stay organized — it does not provide automated diagnosis or treatment recommendations.'}
      </p>
      <h2 className="mt-8 text-xl font-bold text-ink-900">{ar ? 'مبادئنا' : 'Our principles'}</h2>
      <ul className="mt-3 space-y-2 text-ink-700">
        <li>• {ar ? 'خصوصية البيانات الصحية أولًا.' : 'Health-data privacy first.'}</li>
        <li>• {ar ? 'صلاحيات دقيقة ومنع أي وصول غير مصرح.' : 'Least privilege and zero unauthorized access.'}</li>
        <li>• {ar ? 'شفافية مالية وتدقيق كل عملية.' : 'Financial transparency and auditability.'}</li>
        <li>• {ar ? 'تصميم عربي أولًا يناسب السوق المصري.' : 'Arabic-first design built for Egypt.'}</li>
      </ul>
    </section>
  );
}
