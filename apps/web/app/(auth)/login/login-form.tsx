'use client';

import { useState } from 'react';
import { useFormState } from 'react-dom';
import { loginAction, type AuthActionState } from '@/app/actions/auth';
import { SubmitButton } from '@/components/submit-button';

const initial: AuthActionState = {};

export function LoginForm({
  locale = 'ar',
  labels,
}: {
  locale?: 'ar' | 'en';
  labels: { email: string; password: string; submit: string; remember?: string };
}) {
  const [state, action] = useFormState(loginAction, initial);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={action} className="mt-6 space-y-4" noValidate>
      {state.error ? (
        <div className="alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      <div>
        <label className="label" htmlFor="email">
          {labels.email}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="doctor@clinicpro.com"
          required
          className="input"
          dir="ltr"
        />
      </div>
      <div>
        <label className="label" htmlFor="password">
          {labels.password}
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••"
            required
            className="input pe-11"
            dir="ltr"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute inset-y-0 end-0 flex items-center px-3 text-xs font-medium text-ink-500 hover:text-ink-800"
            aria-label={locale === 'ar' ? 'إظهار أو إخفاء كلمة المرور' : 'Toggle password visibility'}
          >
            {showPassword ? (locale === 'ar' ? 'إخفاء' : 'Hide') : locale === 'ar' ? 'عرض' : 'Show'}
          </button>
        </div>
      </div>
      {labels.remember ? (
        <label className="flex items-center gap-2 text-xs text-ink-600">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
          <span>{labels.remember}</span>
        </label>
      ) : null}
      <SubmitButton label={labels.submit} className="w-full" />
    </form>
  );
}
