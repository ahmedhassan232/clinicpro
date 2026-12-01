import Link from 'next/link';
import { getLocale } from '@/lib/i18n';

export default function NotFound() {
  const ar = getLocale() === 'ar';
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-5xl font-extrabold text-brand-600">404</p>
      <h1 className="text-xl font-bold text-ink-900">{ar ? 'الصفحة غير موجودة' : 'Page not found'}</h1>
      <p className="text-sm text-ink-500">
        {ar ? 'تحقق من الرابط أو ارجع إلى لوحة التحكم.' : 'Check the link or return to your dashboard.'}
      </p>
      <Link href="/dashboard" className="btn-primary">
        {ar ? 'لوحة التحكم' : 'Dashboard'}
      </Link>
    </div>
  );
}
