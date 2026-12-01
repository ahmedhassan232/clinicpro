import Link from 'next/link';
import { getLocale, t } from '@/lib/i18n';
import { Card, PageHeader } from '@/components/ui';
import { ActionForm } from '@/components/action-form';
import { linkPatientFileAction } from '@/app/actions/portal';

export default function PortalLinkPage() {
  const locale = getLocale();
  const ar = locale === 'ar';

  return (
    <>
      <PageHeader
        title={ar ? 'ربط الملف الطبي' : 'Link medical file'}
        subtitle={ar ? 'أدخل رقم الملف الطبي (MRN) ورقم الهاتف المسجل لدى العيادة' : 'Enter your MRN and registered clinic phone number'}
        actions={
          <Link href="/portal" className="btn-secondary btn-sm">
            {t(locale, 'common.back')}
          </Link>
        }
      />
      <div className="max-w-lg">
        <Card title={ar ? 'بيانات التحقق' : 'Verification details'}>
          <ActionForm
            action={linkPatientFileAction}
            columns={1}
            resetOnSuccess={false}
            submitLabel={ar ? 'ربط الملف' : 'Link record'}
            fields={[
              { name: 'mrn', label: t(locale, 'patients.mrn'), placeholder: 'CLN-00001', required: true, dir: 'ltr' },
              { name: 'phone', label: t(locale, 'common.phone'), type: 'tel', placeholder: '01012345678', required: true, dir: 'ltr' },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
