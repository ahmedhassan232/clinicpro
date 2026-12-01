import { getLocale, t } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateTime, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader } from '@/components/ui';
import { ActionForm } from '@/components/action-form';
import { createSupportTicketAction, replyClinicTicketAction } from '@/app/actions/support';

interface TicketMessage {
  id: string;
  body: string;
  isStaff: boolean;
  createdAt: string;
}

interface TicketRow {
  id: string;
  subject: string;
  category: string | null;
  priority: string;
  status: string;
  updatedAt: string;
  messages: TicketMessage[];
}

export default async function ClinicSupportPage() {
  const locale = getLocale();
  const ar = locale === 'ar';

  let tickets: TicketRow[] = [];
  let error: string | null = null;

  try {
    const res = await apiFetchEnvelope<TicketRow[]>('/support-tickets?pageSize=30');
    tickets = res.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  return (
    <>
      <PageHeader
        title={t(locale, 'nav.support')}
        subtitle={ar ? 'تواصل مع فريق دعم المنصة وتابع حالة التذاكر' : 'Contact platform support and track ticket updates'}
      />
      <ErrorNote message={error ?? undefined} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card title={ar ? 'تذاكر الدعم الفني' : 'Support tickets'}>
            {tickets.length === 0 ? (
              <EmptyState message={t(locale, 'common.empty')} />
            ) : (
              <div className="space-y-4">
                {tickets.map((ticket) => (
                  <div key={ticket.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink-900">{ticket.subject}</p>
                        <p className="text-xs text-ink-500">
                          {ticket.category ?? (ar ? 'عام' : 'General')} • {ticket.priority}
                        </p>
                      </div>
                      <span className={statusTone(ticket.status)}>{statusLabel(ticket.status, locale)}</span>
                    </div>

                    <div className="mt-3 space-y-2">
                      {ticket.messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`rounded-lg p-3 text-sm ${
                            msg.isStaff ? 'bg-brand-50/70 text-ink-900' : 'bg-slate-50 text-ink-800'
                          }`}
                        >
                          <div className="mb-1 flex items-center justify-between text-[11px] text-ink-500">
                            <span className="font-semibold">
                              {msg.isStaff ? (ar ? 'فريق الدعم' : 'Platform Support') : ar ? 'العيادة' : 'Clinic'}
                            </span>
                            <span dir="ltr">{formatDateTime(msg.createdAt, locale)}</span>
                          </div>
                          <p>{msg.body}</p>
                        </div>
                      ))}
                    </div>

                    {ticket.status !== 'CLOSED' ? (
                      <form action={replyClinicTicketAction} className="mt-3 flex gap-2">
                        <input type="hidden" name="ticketId" value={ticket.id} />
                        <input
                          name="body"
                          placeholder={ar ? 'أضف ردًا…' : 'Write a reply…'}
                          required
                          className="input flex-1"
                        />
                        <button type="submit" className="btn-secondary btn-sm">
                          {ar ? 'إرسال' : 'Send'}
                        </button>
                      </form>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <Card title={ar ? 'فتح تذكرة دعم جديدة' : 'Open support ticket'}>
          <ActionForm
            action={createSupportTicketAction}
            columns={1}
            submitLabel={ar ? 'إرسال التذكرة' : 'Submit ticket'}
            fields={[
              { name: 'subject', label: ar ? 'الموضوع' : 'Subject', required: true },
              { name: 'category', label: ar ? 'التصنيف (فواتير، تقني، تدريب...)' : 'Category' },
              {
                name: 'priority',
                label: ar ? 'الأولوية' : 'Priority',
                type: 'select',
                defaultValue: 'MEDIUM',
                options: [
                  { value: 'LOW', label: ar ? 'منخفضة' : 'Low' },
                  { value: 'MEDIUM', label: ar ? 'متوسطة' : 'Medium' },
                  { value: 'HIGH', label: ar ? 'عالية' : 'High' },
                  { value: 'URGENT', label: ar ? 'عاجلة' : 'Urgent' },
                ],
              },
              { name: 'message', label: ar ? 'التفاصيل' : 'Details', type: 'textarea', required: true },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
