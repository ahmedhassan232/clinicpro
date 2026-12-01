'use client';

import { useFormState } from 'react-dom';
import { SubmitButton } from './submit-button';

export interface FormField {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'number' | 'date' | 'datetime-local' | 'password' | 'textarea' | 'select' | 'hidden';
  required?: boolean;
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
  defaultValue?: string;
  dir?: 'ltr' | 'rtl';
  min?: string | number;
  step?: string | number;
  colSpan?: 1 | 2;
}

export interface ActionState {
  error?: string;
  success?: string;
}

/**
 * Generic, accessible form wired to a server action.
 * Every button submits a real request — no placeholder actions.
 */
export function ActionForm({
  action,
  fields,
  submitLabel,
  columns = 2,
  resetOnSuccess = true,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  fields: FormField[];
  submitLabel: string;
  columns?: 1 | 2;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useFormState(action, {});
  return (
    <form
      action={formAction}
      className="space-y-4"
      noValidate
      key={resetOnSuccess && state.success ? 'reset' : 'form'}
    >
      {state.error ? (
        <div className="alert-error" role="alert">
          {state.error}
        </div>
      ) : null}
      {state.success ? (
        <div className="alert-success" role="status">
          {state.success}
        </div>
      ) : null}

      <div className={columns === 2 ? 'grid grid-cols-1 gap-4 sm:grid-cols-2' : 'space-y-4'}>
        {fields.map((field) => (
          <div key={field.name} className={field.colSpan === 2 && columns === 2 ? 'sm:col-span-2' : ''}>
            {field.type === 'hidden' ? null : (
              <label className="label" htmlFor={field.name}>
                {field.label}
                {field.required ? <span className="text-rose-500"> *</span> : null}
              </label>
            )}
            {field.type === 'textarea' ? (
              <textarea
                id={field.name}
                name={field.name}
                required={field.required}
                placeholder={field.placeholder}
                defaultValue={field.defaultValue}
                rows={3}
                className="input"
                dir={field.dir}
              />
            ) : field.type === 'select' ? (
              <select
                id={field.name}
                name={field.name}
                required={field.required}
                defaultValue={field.defaultValue ?? ''}
                className="input"
              >
                <option value="">—</option>
                {(field.options ?? []).map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={field.name}
                name={field.name}
                type={field.type ?? 'text'}
                required={field.required}
                placeholder={field.placeholder}
                defaultValue={field.defaultValue}
                dir={field.dir}
                min={field.min}
                step={field.step}
                className="input"
              />
            )}
          </div>
        ))}
      </div>

      <SubmitButton label={submitLabel} />
    </form>
  );
}
