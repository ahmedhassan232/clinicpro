import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getLocale, t } from '@/lib/i18n';
import { getAccessToken } from '@/lib/session';
import { RegisterForm } from './register-form';

export default function RegisterPage() {
  if (getAccessToken()) redirect('/dashboard');
  const locale = getLocale();
  return (
    <div className="mx-auto max-w-md py-2">
      <h1 className="text-2xl font-bold text-ink-900">{t(locale, 'auth.createClinicTitle')}</h1>
      <p className="mt-1 text-sm text-ink-500">{t(locale, 'auth.createClinicSubtitle')}</p>
      <RegisterForm
        labels={{
          fullName: t(locale, 'auth.fullName'),
          email: t(locale, 'auth.email'),
          password: t(locale, 'auth.password'),
          phone: t(locale, 'auth.phone'),
          clinicName: locale === 'ar' ? 'اسم العيادة' : 'Clinic name',
          submit: t(locale, 'auth.register'),
        }}
      />
      <p className="mt-6 text-center text-sm text-ink-500">
        {t(locale, 'auth.haveAccount')}{' '}
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          {t(locale, 'auth.login')}
        </Link>
      </p>
    </div>
  );
}
