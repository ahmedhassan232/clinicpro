'use client';

import { useFormStatus } from 'react-dom';

/** Real submit button that reflects the pending state of the enclosing form action. */
export function SubmitButton({
  label,
  pendingLabel = 'جارٍ التنفيذ…',
  variant = 'primary',
  className = '',
}: {
  label: string;
  pendingLabel?: string;
  variant?: 'primary' | 'secondary' | 'danger';
  className?: string;
}) {
  const { pending } = useFormStatus();
  const variantClass =
    variant === 'secondary' ? 'btn-secondary' : variant === 'danger' ? 'btn-danger' : 'btn-primary';
  return (
    <button type="submit" className={`${variantClass} ${className}`} disabled={pending} aria-busy={pending}>
      {pending ? pendingLabel : label}
    </button>
  );
}
