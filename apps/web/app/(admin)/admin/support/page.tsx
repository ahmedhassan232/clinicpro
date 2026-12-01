import { getLocale, t } from '@/lib/i18n';
import { apiFetchEnvelope, ApiError } from '@/lib/api';
import { formatDateTime, statusLabel, statusTone } from '@/lib/format';
import { Card, EmptyState, ErrorNote, PageHeader } from '@/components/ui';
import { replyAdminTicketAction, updateAdminTicketStatusAction } from '@/app/actions/support';

interface AdminTicketRow {
  id: string;
  subject: string;
  category: string | null;
  priority: string;
  status: string;
  updatedAt: string;
  clinic: { id: string; name: string; nameAr: string | null } | null;
  messages: Array<{ id: string; body: string; isStaff: boolean; createdAt: string }>;
}

export default async function AdminSupportPage() {
  const locale = getLocale();
  const ar = locale === 'ar';

  let tickets: AdminTicketRow[] = [];
  let error: string | null = null;

  try {
    const res = await apiFetchEnvelope<AdminTicketRow[]>('/admin/support-tickets?pageSize=50', { scoped: false });
    tickets = res.data;
  } catch (err) {
    error = err instanceof ApiError ? err.message : t(locale, 'common.error');
  }

  return (
    <>
      <PageHeader
        title={ar ? 'تذاكر الدعم الفني' : 'Support tickets'}
        subtitle={ar ? 'متابعة والرد على تذاكر العيادات' : 'Review and reply to clinic support requests'}
      />
      <ErrorNote message={error ?? undefined} />

      <Card title={ar ? 'التذاكر الواردة' : 'Incoming tickets'}>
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
                      {ticket.clinic ? (ar && ticket.clinic.nameAr ? ticket.clinic.nameAr : ticket.clinic.name) : '-'} •{' '}
                      {ticket.category ?? (ar ? 'عام' : 'General')} • {ticket.priority}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={statusTone(ticket.status)}>{statusLabel(ticket.status, locale)}</span>
                    {ticket.status !== 'RESOLVED' ? (
                      <form action={updateAdminTicketStatusAction}>
                        <input type="hidden" name="ticketId" value={ticket.id} />
                        <input type="hidden" name="status" value="RESOLVED" />
                        <button type="submit" className="btn-secondary btn-sm">
                          {ar ? 'تحديد كمحلولة' : 'Mark resolved'}
                        </button>
                      </form>
                    ) : null}
                    {ticket.status !== 'CLOSED' ? (
                      <form action={updateAdminTicketStatusAction}>
                        <input type="hidden" name="ticketId" value={ticket.id} />
                        <input type="hidden" name="status" value="CLOSED" />
                        <button type="submit" className="btn-ghost btn-sm">
                          {ar ? 'إغلاق' : 'Close'}
                        </button>
                      </form>
                    ) : null}
                  </div>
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
                          {msg.isStaff ? (ar ? 'رد الدعم' : 'Support staff') : ar ? 'العيادة' : 'Clinic'}
                        </span>
                        <span dir="ltr">{formatDateTime(msg.createdAt, locale)}</span>
                      </div>
                      <p>{msg.body}</p>
                    </div>
                  ))}
                </div>

                {ticket.status !== 'CLOSED' ? (
                  <form action={replyAdminTicketAction} className="mt-3 flex gap-2">
                    <input type="hidden" name="ticketId" value={ticket.id} />
                    <input
                      name="body"
                      placeholder={ar ? 'اكتب رد فريق الدعم…' : 'Write support reply…'}
                      required
                      className="input flex-1"
                    />
                    <button type="submit" className="btn-primary btn-sm">
                      {ar ? 'رد' : 'Reply'}
                    </button>
                  </form>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
