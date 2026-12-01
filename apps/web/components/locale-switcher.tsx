'use client';

import { useTransition } from 'react';
import { switchLocale } from '@/app/actions/locale';

export function LocaleSwitcher({ current }: { current: 'ar' | 'en' }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn-secondary btn-sm"
      disabled={pending}
      onClick={() =>
        start(() => {
          void switchLocale(current === 'ar' ? 'en' : 'ar');
        })
      }
      aria-label={current === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
    >
      {current === 'ar' ? 'English' : 'العربية'}
    </button>
  );
}
