'use client';

import { useFormState } from 'react-dom';
import { recordPaymentAction, type InvoiceState } from '@/app/actions/invoices';
import { SubmitButton } from '@/components/submit-button';

export function PaymentForm({
  invoiceId,
  balance,
  labels,
}: {
  invoiceId: string;
  balance: string;
  labels: { amount: string; method: string; submit: string; cash: string; bank: string; card: string; online: string; other: string };
}) {
  const [state, action] = useFormState(recordPaymentAction, {} as InvoiceState);
  return (
    <form action={action} className="space-y-3" noValidate>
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
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <div>
        <label className="label" htmlFor="amount">
          {labels.amount}
        </label>
        <input
          id="amount"
          name="amount"
          type="number"
          min="0.01"
          step="0.01"
          max={balance}
          defaultValue={balance}
          required
          className="input"
          dir="ltr"
        />
      </div>
      <div>
        <label className="label" htmlFor="method">
          {labels.method}
        </label>
        <select id="method" name="method" className="input" defaultValue="CASH">
          <option value="CASH">{labels.cash}</option>
          <option value="BANK_TRANSFER">{labels.bank}</option>
          <option value="CARD">{labels.card}</option>
          <option value="ONLINE">{labels.online}</option>
          <option value="OTHER">{labels.other}</option>
        </select>
      </div>
      <SubmitButton label={labels.submit} className="w-full" />
    </form>
  );
}
