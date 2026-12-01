import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getLocale } from '@/lib/i18n';
import { getActiveClinicId } from '@/lib/session';
import { PageHeader } from '@/components/ui';
import { NewClinicForm } from './new-clinic-form';

export default function NewClinicPage() {
  if (getActiveClinicId()) redirect('/dashboard');
  const locale = getLocale();
  return (
    <>
      <PageHeader
        title={locale === 'ar' ? 'إنشاء عيادة' : 'Create a clinic'}
        subtitle={
          locale === 'ar'
            ? 'أدخل بيانات العيادة لبدء الفترة التجريبية وتعيينك كمالك.'
            : 'Enter your clinic details your 14-day trial and owner role.'
        }
        actions={
          <Link href="/portal/link" className="btn-secondary btn-sm">
            {locale === 'ar' ? 'هل أنت مريض؟ اربط ملفك الطبي' : 'Patient? Link your record'}
          </Link>
        }
      />
      <NewClinicForm locale={locale} />
    </>
  );
}
