'use client';

import { useTransition } from 'react';
import { changeAppointmentStatusAction } from '@/app/actions/appointments';

export function StatusActions({
  appointmentId,
  status,
  labels,
}: {
  appointmentId: string;
  status: string;
  labels: { checkIn: string; complete: string; cancel: string };
}) {
  const [pending, start] = useTransition();
  const run = (action: 'check-in' | 'complete' | 'cancel') =>
    start(() => {
      void changeAppointmentStatusAction(appointmentId, action);
    });

  const canCheckIn = ['PENDING', 'CONFIRMED'].includes(status);
  const canComplete = ['CHECKED_IN', 'IN_PROGRESS'].includes(status);
  const canCancel = !['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(status);

  if (!canCheckIn && !canComplete && !canCancel) return <span className="text-xs text-slate-400">—</span>;

  return (
    <div className="flex flex-wrap gap-1.5">
      {canCheckIn ? (
        <button type="button" className="btn-secondary btn-sm" disabled={pending} onClick={() => run('check-in')}>
          {labels.checkIn}
        </button>
      ) : null}
      {canComplete ? (
        <button type="button" className="btn-primary btn-sm" disabled={pending} onClick={() => run('complete')}>
          {labels.complete}
        </button>
      ) : null}
      {canCancel ? (
        <button type="button" className="btn-danger btn-sm" disabled={pending} onClick={() => run('cancel')}>
          {labels.cancel}
        </button>
      ) : null}
    </div>
  );
}
