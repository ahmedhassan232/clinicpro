'use client';

import { useFormState } from 'react-dom';
import { registerAction, type AuthActionState } from '@/app/actions/auth';
import { SubmitButton } from '@/components/submit-button';

const initial: AuthActionState = {};

export function RegisterForm({
  labels,
}: {
  labels: { fullName: string; email: string; password: string; phone: string; clinicName: string; submit: string };
}) {
  const [state, action] = useFormState(registerAction, initial);
  return (
    <form action={action} className="mt-6 space-y-4" noValidate>
      {state.error ? (
        <div className="alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      <div>
        <label className="label" htmlFor="fullName">
          {labels.fullName}
        </label>
        <input id="fullName" name="fullName" required minLength={3} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="clinicName">
          {labels.clinicName}
        </label>
        <input id="clinicName" name="clinicName" minLength={3} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="email">
          {labels.email}
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" dir="ltr" />
      </div>
      <div>
        <label className="label" htmlFor="phone">
          {labels.phone}
        </label>
        <input
          id="phone"
          name="phone"
          required
          inputMode="numeric"
          pattern="01[0-9]{9}"
          placeholder="01xxxxxxxxx"
          className="input"
          dir="ltr"
        />
      </div>
      <div>
        <label className="label" htmlFor="password">
          {labels.password}
        </label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={10} className="input" dir="ltr" />
      </div>
      <SubmitButton label={labels.submit} className="w-full" />
    </form>
  );
}
