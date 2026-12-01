import { getLocale } from '@/lib/i18n';

export default function PrivacyPage() {
  const ar = getLocale() === 'ar';
  return (
    <section className="mx-auto w-full max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-extrabold text-ink-900">{ar ? 'سياسة الخصوصية' : 'Privacy Policy'}</h1>
      <div className="mt-6 space-y-4 text-sm leading-7 text-ink-700">
        <p>
          {ar
            ? 'نتعامل مع البيانات الصحية باعتبارها بيانات شديدة الحساسية. الوصول إليها مقيّد بالأدوار والصلاحيات، ويُسجَّل في سجل عمليات غير قابل للتعديل.'
            : 'Health data is treated as highly sensitive. Access is restricted by role and permission, and recorded in an append-only audit log.'}
        </p>
        <p>
          {ar
            ? 'لا نخزن كلمات المرور أو رموز الجلسات بصورة قابلة للقراءة، ولا نضع أي بيانات صحية في التخزين المحلي للمتصفح.'
            : 'Passwords and session tokens are never stored in readable form, and no health data is stored in browser local storage.'}
        </p>
        <p>
          {ar
            ? 'يتم فصل بيانات كل عيادة عن غيرها، ولا يمكن لأي مستخدم الوصول إلى بيانات عيادة أخرى.'
            : 'Each clinic’s data is isolated; no user can access another clinic’s data.'}
        </p>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800">
          {ar
            ? 'ملاحظة: يجب مراجعة سياسة الخصوصية النهائية مع مستشار قانوني متخصص في حماية البيانات والقطاع الصحي المصري قبل الإطلاق التجاري.'
            : 'Note: the final privacy policy must be reviewed with legal counsel specialized in Egyptian data protection and healthcare regulation before commercial launch.'}
        </div>
      </div>
    </section>
  );
}
