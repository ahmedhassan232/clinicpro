import React, { createContext, useContext, useMemo, useState } from 'react';
import type { Locale } from './i18n';

interface LocaleState {
  locale: Locale;
  toggle: () => void;
}

const LocaleContext = createContext<LocaleState | null>(null);

/** Locale is kept in memory: Arabic is the default for Egyptian users. */
export function LocaleProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [locale, setLocale] = useState<Locale>('ar');
  const value = useMemo<LocaleState>(
    () => ({ locale, toggle: () => setLocale((current) => (current === 'ar' ? 'en' : 'ar')) }),
    [locale],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleState {
  const context = useContext(LocaleContext);
  if (!context) throw new Error('useLocale must be used inside LocaleProvider');
  return context;
}
