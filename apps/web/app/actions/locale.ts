'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { LOCALE_COOKIE } from '@/lib/i18n';

export async function switchLocale(locale: 'ar' | 'en'): Promise<void> {
  cookies().set(LOCALE_COOKIE, locale, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  redirect(locale === 'ar' ? '/dashboard' : '/dashboard');
}
