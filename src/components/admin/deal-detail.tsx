'use client';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowLeft, Check, ExternalLink, Mail, MessageCircle, Phone, Send, SquarePen, Trash2, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  CURRENCIES,
  DEAL_STATUSES,
  money,
  PROPOSAL_STATUS_LABEL,
  PROPOSAL_STATUSES,
  STATUS_INFO,
  type Currency,
  type DealInput,
  type DealStatus,
} from '@/lib/deals';
import { CHANGE_COLORS, CLIENT_VISIBLE_STATUSES, EDIT_REQUEST_LABEL } from '@/lib/portal';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { adminApi, inviteNotice } from './api';
import AdminThumb from './admin-thumb';
import DealPayments, { type Payment } from './deal-payments';
import { DealForm, fieldClass, type DealFields } from './deal-form';
import { InquirySection, type Inquiry } from './inquiry-section';

// Quill touches `document`, so it loads in the browser only.
const ProposalEditor = dynamic(() => import('./proposal-editor'), {
  ssr: false,
  loading: () => <p className="text-sm text-muted-foreground">Editor লোড হচ্ছে…</p>,
});

type Note = { id: string; text: string; createdAt: string };
type Proposed = { price: number | null; currency: Currency; advancePercent: number | null; deadline: string | null; content: string };
type EditRequest = {
  id: string;
  message: string;
  status: keyof typeof EDIT_REQUEST_LABEL;
  createdAt: string;
  submittedAt: string | null;
  proposed: Proposed | null;
};
type Invite = { sent: boolean; message: string } | null;
type Proposal = {
  price: number | null;
  currency: Currency;
  advancePercent: number | null;
  deadline: string | null;
  status: (typeof PROPOSAL_STATUSES)[number];
  content: string;
};
type Deal = {
  id: string;
  title: string;
  clientName: string;
  clientEmail: string | null;
  clientPhone: string | null;
  company: string | null;
  source: string | null;
  budget: string | null;
  summary: string | null;
  status: DealStatus;
  cancelReason: string | null;
  createdAt: string;
  notes: Note[];
  proposal: Proposal | null;
  clientAccount: { email: string } | null;
  portalInvitedAt: string | null;
  editRequests: EditRequest[];
  inquiries: Inquiry[];
  payments: Payment[];
  review: { rating: number; text: string; imageUrl: string | null; updatedAt: string } | null;
};

const emptyProposal: Proposal = { price: null, currency: 'BDT', advancePercent: 50, deadline: null, status: 'draft', content: '' };
const fields = (deal: Deal): DealFields => ({
  title: deal.title,
  clientName: deal.clientName,
  clientEmail: deal.clientEmail ?? '',
  clientPhone: deal.clientPhone ?? '',
  company: deal.company ?? '',
  source: deal.source ?? '',
  budget: deal.budget ?? '',
  summary: deal.summary ?? '',
});
const dateTime = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const daysLeft = (deadline: string) => Math.ceil((new Date(`${deadline}T00:00:00`).getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
// wa.me wants digits only, with the country code (Bangladesh numbers written 01… get 880).
const whatsapp = (phone: string) => {
  const digits = phone.replace(/\D/g, '');
  return `https://wa.me/${digits.startsWith('0') ? `88${digits}` : digits}`;
};

/** An empty email or phone: typed straight into the client card, no dialog. */
function QuickContact({
  type,
  label,
  placeholder,
  busy,
  onSave,
}: {
  type: 'email' | 'tel';
  label: string;
  placeholder: string;
  busy: boolean;
  onSave: (value: string) => Promise<boolean>;
}) {
  const [value, setValue] = useState('');
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        if (value.trim() && (await onSave(value.trim()))) setValue('');
      }}
      className="flex gap-2"
    >
      <input
        type={type}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label={label}
        placeholder={placeholder}
        maxLength={type === 'email' ? 254 : 40}
        spellCheck={false}
        className={`${fieldClass} min-w-0 flex-1 py-1.5`}
      />
      <button disabled={busy || !value.trim()} className="shrink-0 rounded-lg border border-border px-3 text-xs disabled:opacity-50">
        যোগ করো
      </button>
    </form>
  );
}

function ProposalSection({
  deal,
  busy,
  run,
}: {
  deal: Deal;
  busy: boolean;
  run: (action: () => Promise<unknown>, done: string) => Promise<boolean>;
}) {
  const [proposal, setProposal] = useState<Proposal>(deal.proposal ?? emptyProposal);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof Proposal>(key: K, value: Proposal[K]) => {
    setProposal((current) => ({ ...current, [key]: value }));
    setDirty(true);
  };

  // Unsaved proposal: ask before leaving the page.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save(event?: FormEvent) {
    event?.preventDefault();
    setSaving(true);
    try {
      await adminApi(`/api/admin/deals/${deal.id}/proposal`, { method: 'PUT', body: JSON.stringify(proposal) });
      setDirty(false);
      toast.success('Proposal সেভ হলো');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function uploadImage(file: File) {
    const form = new FormData();
    form.append('file', file);
    const { image } = await adminApi<{ image: { url: string } }>(`/api/admin/deals/${deal.id}/images`, { method: 'POST', body: form });
    return image.url;
  }

  const advance = proposal.price != null && proposal.advancePercent != null ? (proposal.price * proposal.advancePercent) / 100 : null;
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Proposal</h2>
        {dirty && <span className="text-xs text-amber-400">সেভ করা হয়নি</span>}
      </div>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="block space-y-1.5 lg:col-span-2">
            <span className="text-sm font-medium">দাম</span>
            <div className="flex gap-2">
              <select value={proposal.currency} onChange={(e) => set('currency', e.target.value as Currency)} className={`${fieldClass} !w-24`}>
                {CURRENCIES.map((currency) => (
                  <option key={currency}>{currency}</option>
                ))}
              </select>
              <input
                type="number"
                min={0}
                step="0.01"
                value={proposal.price ?? ''}
                onChange={(e) => set('price', e.target.value === '' ? null : Number(e.target.value))}
                placeholder="0"
                className={fieldClass}
              />
            </div>
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">অগ্রিম %</span>
            <input
              type="number"
              min={0}
              max={100}
              value={proposal.advancePercent ?? ''}
              onChange={(e) => set('advancePercent', e.target.value === '' ? null : Math.round(Number(e.target.value)))}
              className={fieldClass}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Deadline</span>
            <input type="date" value={proposal.deadline ?? ''} onChange={(e) => set('deadline', e.target.value || null)} className={fieldClass} />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">অবস্থা</span>
            <select value={proposal.status} onChange={(e) => set('status', e.target.value as Proposal['status'])} className={fieldClass}>
              {PROPOSAL_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {PROPOSAL_STATUS_LABEL[status]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-xs text-muted-foreground">
          {advance != null && <>অগ্রিম {money(advance, proposal.currency)}, বাকি {money(proposal.price! - advance, proposal.currency)}. </>}
          {proposal.deadline && (
            <>
              Deadline {new Date(`${proposal.deadline}T00:00:00`).toLocaleDateString(undefined, { dateStyle: 'long' })}
              {' · '}
              {daysLeft(proposal.deadline) >= 0 ? `${daysLeft(proposal.deadline)} দিন বাকি` : `${-daysLeft(proposal.deadline)} দিন পেরিয়ে গেছে`}
            </>
          )}
        </p>
        <DealPayments dealId={deal.id} payments={deal.payments} price={proposal.price} currency={proposal.currency} busy={busy} run={run} />
        <ProposalEditor initialContent={proposal.content} onChange={(content) => set('content', content)} uploadImage={uploadImage} />
        <button disabled={saving || !dirty} className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50">
          {saving ? 'সেভ হচ্ছে…' : 'Proposal সেভ করো'}
        </button>
      </form>
    </section>
  );
}

/**
 * The client portal for this deal: whether the login email went out, a button to send a new
 * password, and the client's edit requests to approve or decline.
 */
function PortalSection({
  deal,
  busy,
  run,
}: {
  deal: Deal;
  busy: boolean;
  run: (action: () => Promise<unknown>, done: string) => Promise<boolean>;
}) {
  const visible = ['proposal', 'confirmed', 'in_progress', 'delivered'].includes(deal.status);
  const decide = (requestId: string, action: 'approve' | 'decline') =>
    run(
      () => adminApi(`/api/admin/deals/${deal.id}/edit-requests/${requestId}`, { method: 'PUT', body: JSON.stringify({ action }) }),
      action === 'approve' ? 'Approve হলো, ক্লায়েন্ট এখন এডিট করতে পারবে' : 'না করা হলো',
    );
  const scrollToReview = () => document.getElementById('client-edit-review')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const resend = () =>
    confirm(`${deal.clientEmail}-এ নতুন পাসওয়ার্ডসহ login মেইল যাবে, আগের পাসওয়ার্ড আর চলবে না। পাঠাবে?`) &&
    void run(async () => {
      const { invite } = await adminApi<{ invite: Invite }>(`/api/admin/deals/${deal.id}/portal`, { method: 'POST' });
      if (invite && !invite.sent) throw new Error(invite.message);
    }, 'Login মেইল গেল');

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <h2 className="font-semibold">ক্লায়েন্ট পোর্টাল</h2>
      <div className="space-y-1 text-sm text-muted-foreground">
        {deal.portalInvitedAt ? (
          <p>
            Login মেইল গেছে {dateTime(deal.portalInvitedAt)}
            {deal.clientAccount && <> · {deal.clientAccount.email}</>}
          </p>
        ) : (
          <p>Proposal ধাপে নিলে ক্লায়েন্টের ইমেইলে login মেইল যাবে (একবারই)।</p>
        )}
        <p>
          {visible
            ? 'ক্লায়েন্ট এই proposal দেখতে আর এডিট করে review-এ পাঠাতে পারে। তুমি apply না করা পর্যন্ত কিছু বদলায় না।'
            : 'এই ধাপে ক্লায়েন্ট কিছু দেখতে পায় না।'}
        </p>
      </div>
      <div className="flex flex-wrap gap-3 text-xs">
        {deal.clientEmail && (deal.portalInvitedAt || visible) && (
          <button type="button" disabled={busy} onClick={resend} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 disabled:opacity-50">
            <Send size={12} /> Login মেইল পাঠাও (নতুন পাসওয়ার্ড)
          </button>
        )}
        <a href="/client/login" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
          <ExternalLink size={12} /> Client login পাতা
        </a>
      </div>
      {deal.review && (
        <div className="space-y-2 rounded-lg border border-amber-400/40 bg-amber-400/5 p-3">
          <h3 className="flex items-center justify-between text-sm font-medium">
            ক্লায়েন্টের review
            <span className="text-base tracking-wider text-amber-400" aria-label={`${deal.review.rating} / 5`}>
              {'★'.repeat(deal.review.rating)}
              <span className="text-muted-foreground">{'★'.repeat(5 - deal.review.rating)}</span>
            </span>
          </h3>
          <p className="whitespace-pre-wrap text-sm">{deal.review.text}</p>
          {deal.review.imageUrl && (
            <a href={deal.review.imageUrl} target="_blank" rel="noopener noreferrer" className="block w-fit">
              <AdminThumb src={deal.review.imageUrl} alt="Review-এর ছবি" className="h-28 w-auto rounded-md border border-border object-cover" />
            </a>
          )}
          <p className="text-xs text-muted-foreground">{dateTime(deal.review.updatedAt)}</p>
        </div>
      )}
      {deal.editRequests.length > 0 && (
        <div className="space-y-2 pt-1">
          <h3 className="text-sm font-medium">ক্লায়েন্টের এডিট</h3>
          <ul className="space-y-2">
            {deal.editRequests.map((request) => (
              <li
                key={request.id}
                className={`rounded-lg border p-3 text-sm ${request.status === 'pending' || request.status === 'submitted' ? 'border-amber-400/60' : 'border-border'}`}
              >
                <p className="whitespace-pre-wrap">{request.message}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {dateTime(request.createdAt)} · {EDIT_REQUEST_LABEL[request.status]}
                </p>
                {request.status === 'submitted' && (
                  <button
                    type="button"
                    onClick={scrollToReview}
                    className="mt-2 inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
                  >
                    Review করো
                  </button>
                )}
                {(request.status === 'pending' || request.status === 'approved') && (
                  <div className="mt-2 flex gap-2">
                    {request.status === 'pending' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void decide(request.id, 'approve')}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:opacity-50"
                      >
                        <Check size={12} /> Approve
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void decide(request.id, 'decline')}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs disabled:opacity-50"
                    >
                      <X size={12} /> {request.status === 'approved' ? 'অনুমতি ফেরত নাও' : 'না'}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

const reviewMoney = (value: number | null, currency: Currency) => (value === null ? '—' : money(value, currency));
const reviewDate = (value: string | null) =>
  value ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '—';

/**
 * The client's saved edit, waiting for the owner: price, advance and deadline side by side (changed
 * rows marked) and the body with every change highlighted. Nothing is live until "Apply".
 */
function ReviewPanel({
  deal,
  request,
  busy,
  run,
}: {
  deal: Deal;
  request: EditRequest & { proposed: Proposed };
  busy: boolean;
  run: (action: () => Promise<unknown>, done: string) => Promise<boolean>;
}) {
  const current = deal.proposal ?? emptyProposal;
  const next = request.proposed;
  const rows = [
    { label: 'দাম', before: reviewMoney(current.price, current.currency), after: reviewMoney(next.price, next.currency) },
    { label: 'অগ্রিম %', before: current.advancePercent ?? '—', after: next.advancePercent ?? '—' },
    { label: 'Deadline', before: reviewDate(current.deadline), after: reviewDate(next.deadline) },
  ].map((row) => ({ ...row, changed: String(row.before) !== String(row.after) }));
  const bodyChanged = current.content !== next.content;
  const decide = (action: 'apply' | 'reject') =>
    confirm(action === 'apply' ? 'ক্লায়েন্টের এডিট proposal-এ বসিয়ে দেবে?' : 'ক্লায়েন্টের এডিট বাতিল করবে? Proposal আগের মতোই থাকবে।') &&
    void run(
      () => adminApi(`/api/admin/deals/${deal.id}/edit-requests/${request.id}`, { method: 'PUT', body: JSON.stringify({ action }) }),
      action === 'apply' ? 'ক্লায়েন্টের এডিট apply হলো' : 'ক্লায়েন্টের এডিট বাতিল হলো',
    );

  return (
    <section id="client-edit-review" className="scroll-mt-4 space-y-4 rounded-xl border-2 border-amber-400/70 bg-card p-4 md:p-6">
      <div>
        <h2 className="text-xl font-semibold">ক্লায়েন্টের এডিট: review করো</h2>
        <p className="text-sm text-muted-foreground">
          {request.submittedAt && <>পাঠিয়েছে {dateTime(request.submittedAt)}. </>}
          Apply না করা পর্যন্ত proposal আগের মতোই আছে, ক্লায়েন্টও আগেরটাই দেখছে।
        </p>
        <p className="mt-1 whitespace-pre-wrap text-sm">ক্লায়েন্টের কথা: {request.message}</p>
      </div>
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr>
            <th className="py-1 font-normal" />
            <th className="py-1 font-normal">আগে</th>
            <th className="py-1 font-normal">ক্লায়েন্টের এডিট</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} style={row.changed ? { background: CHANGE_COLORS.restyled } : undefined}>
              <td className="px-2 py-1.5 font-medium">{row.label}</td>
              <td className={`px-2 py-1.5 ${row.changed ? 'line-through opacity-70' : ''}`}>{row.before}</td>
              <td className={`px-2 py-1.5 ${row.changed ? 'font-semibold' : ''}`}>{row.after}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">লেখা</span>
          {bodyChanged ? (
            <>
              <span className="rounded px-1.5 py-0.5 text-foreground" style={{ background: CHANGE_COLORS.added }}>যোগ করেছে</span>
              <span className="rounded px-1.5 py-0.5 text-foreground line-through" style={{ background: CHANGE_COLORS.removed }}>মুছেছে</span>
              <span className="rounded px-1.5 py-0.5 text-foreground" style={{ background: CHANGE_COLORS.restyled }}>format বদলেছে</span>
            </>
          ) : (
            <span>লেখায় কোনো বদল নেই</span>
          )}
        </div>
        <div className="rounded-lg border border-border p-3">
          <ProposalEditor key={request.id} initialContent={next.content} compareTo={current.content} readOnly />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => decide('apply')} className="inline-flex items-center gap-1 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
          <Check size={14} /> Apply করো
        </button>
        <button type="button" disabled={busy} onClick={() => decide('reject')} className="inline-flex items-center gap-1 rounded-lg border border-border px-4 py-2 text-sm disabled:opacity-50">
          <X size={14} /> বাতিল করো
        </button>
      </div>
    </section>
  );
}

/** One piece of client work: who, which step, its timeline and its proposal. */
export default function DealDetail({ id }: { id: string }) {
  const router = useRouter();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [cancelReason, setCancelReason] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(() => {
    adminApi<{ deal: Deal }>(`/api/admin/deals/${id}`)
      .then(({ deal }) => {
        setDeal(deal);
        setError('');
      })
      .catch((e: Error) => setError(e.message));
  }, [id]);
  useEffect(load, [load]);

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await action();
      toast.success(done);
      load();
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const changeStatus = (status: DealStatus, reason?: string) =>
    run(async () => {
      const { invite } = await adminApi<{ invite: Invite }>(`/api/admin/deals/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, cancelReason: reason }),
      });
      inviteNotice(invite, toast);
    }, `${STATUS_INFO[status].label}-এ নেওয়া হলো`);

  // The API takes the whole form, so a quick email/phone is sent with the rest unchanged.
  const saveDeal = async (values: DealInput) => {
    const { invite } = await adminApi<{ invite: Invite }>(`/api/admin/deals/${id}`, { method: 'PUT', body: JSON.stringify(values) });
    inviteNotice(invite, toast);
  };
  const saveContact = (change: Partial<DealFields>) => run(() => saveDeal({ ...fields(deal!), ...change }), 'যোগ হলো');

  if (error) return <p role="alert" className="text-sm text-red-400">{error}</p>;
  if (!deal) return <p role="status" className="text-sm text-muted-foreground">লোড হচ্ছে…</p>;
  const review = deal.editRequests.find(
    (request): request is EditRequest & { proposed: Proposed } => request.status === 'submitted' && request.proposed !== null,
  );

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href="/admin/clients" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft size={15} /> Clients
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-start gap-3">
              <h1 className="min-w-0 text-3xl font-bold break-words">{deal.title}</h1>
              <button
                type="button"
                onClick={() => setEditing(true)}
                aria-label="নাম আর তথ্য বদলাও"
                title="বদলাও"
                className="mt-0.5 shrink-0 rounded-lg border border-border p-2 hover:border-primary hover:text-primary"
              >
                <SquarePen size={16} />
              </button>
            </div>
            <p className="text-sm text-muted-foreground">
              {deal.clientName}
              {deal.company ? ` · ${deal.company}` : ''}
              {deal.source ? ` · ${deal.source}` : ''}
              {deal.clientPhone && (
                <>
                  {' · '}
                  <a href={whatsapp(deal.clientPhone)} target="_blank" rel="noopener noreferrer" className="text-emerald-400 hover:underline">
                    WhatsApp
                  </a>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`size-2.5 rounded-full ${STATUS_INFO[deal.status].tone}`} />
            <select
              aria-label="ধাপ"
              value={deal.status}
              disabled={busy}
              onChange={(e) => {
                const status = e.target.value as DealStatus;
                if (status === 'cancelled') setCancelReason('');
                else void changeStatus(status);
              }}
              className={`${fieldClass} !w-auto`}
            >
              {DEAL_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_INFO[status].label}
                </option>
              ))}
            </select>
          </div>
        </div>
        {deal.status === 'cancelled' && deal.cancelReason && <p className="text-sm text-rose-400">বাতিলের কারণ: {deal.cancelReason}</p>}
      </div>

      {/* A client's edit waiting for review comes first, full width, so it is not missed. */}
      {review && <ReviewPanel deal={deal} request={review} busy={busy} run={run} />}

      {/* One thing at a time. A written proposal rarely changes, so the page then opens on Inquiry. */}
      <Tabs
        defaultValue={deal.proposal?.content ? 'inquiry' : 'proposal'}
        orientation="vertical"
        className="grid items-start gap-4 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-6"
      >
        {/* On the left; a phone has no room for a side column, so there they are a row. */}
        <TabsList className="h-auto max-w-full justify-start overflow-x-auto md:sticky md:top-4 md:flex-col md:items-stretch md:gap-1 md:border md:border-border md:bg-card md:p-2">
          {[
            { value: 'inquiry', label: 'Inquiry', count: deal.inquiries.filter((item) => !item.answer).length },
            { value: 'proposal', label: 'Proposal' },
            { value: 'timeline', label: 'টাইমলাইন' },
            { value: 'client', label: 'ক্লায়েন্ট', count: deal.editRequests.filter((request) => request.status === 'pending').length },
          ].map(({ value, label, count }) => (
            <TabsTrigger key={value} value={value} className="gap-1.5 px-4 py-1.5 md:justify-between md:px-3 md:py-2 md:data-[state=active]:bg-primary/10 md:data-[state=active]:text-primary">
              {label}
              {!!count && <span className="rounded-full bg-amber-400/20 px-1.5 text-xs text-amber-400">{count}</span>}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="inquiry" className="mt-0 min-w-0">
          <InquirySection dealId={id} inquiries={deal.inquiries} clientCanSee={CLIENT_VISIBLE_STATUSES.includes(deal.status)} busy={busy} run={run} />
        </TabsContent>

        {/* Stays mounted, so unsaved writing survives a look at another tab. */}
        <TabsContent value="proposal" forceMount className="mt-0 min-w-0 data-[state=inactive]:hidden">
          {/* An applied client edit reloads the editor with their version. */}
          <ProposalSection key={deal.editRequests.filter((request) => request.status === 'done').length} deal={deal} busy={busy} run={run} />
        </TabsContent>

        <TabsContent value="client" className="mt-0 min-w-0 space-y-6">
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <section className="space-y-3 rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">ক্লায়েন্ট</h2>
                <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs hover:border-primary hover:text-primary">
                  <SquarePen size={13} /> বদলাও
                </button>
              </div>
              <dl className="space-y-1.5 text-sm">
                <div>
                  <dt className="sr-only">নাম</dt>
                  <dd className="font-medium">{deal.clientName}</dd>
                </div>
                {deal.clientEmail ? (
                  <dd>
                    <a href={`mailto:${deal.clientEmail}`} className="inline-flex items-center gap-1.5 hover:underline">
                      <Mail size={14} /> {deal.clientEmail}
                    </a>
                  </dd>
                ) : (
                  <dd>
                    <QuickContact type="email" label="ক্লায়েন্টের ইমেইল" placeholder="ইমেইল যোগ করো" busy={busy} onSave={(value) => saveContact({ clientEmail: value })} />
                  </dd>
                )}
                {deal.clientPhone ? (
                  <dd className="flex flex-wrap gap-3">
                    <a href={`tel:${deal.clientPhone}`} className="inline-flex items-center gap-1.5 hover:underline">
                      <Phone size={14} /> {deal.clientPhone}
                    </a>
                    <a href={whatsapp(deal.clientPhone)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-emerald-400 hover:underline">
                      <MessageCircle size={14} /> WhatsApp
                    </a>
                  </dd>
                ) : (
                  <dd>
                    <QuickContact type="tel" label="ক্লায়েন্টের ফোন" placeholder="ফোন / WhatsApp নম্বর যোগ করো" busy={busy} onSave={(value) => saveContact({ clientPhone: value })} />
                  </dd>
                )}
                {deal.budget && <dd className="text-muted-foreground">আনুমানিক বাজেট: {deal.budget}</dd>}
                {deal.summary && <dd className="whitespace-pre-wrap pt-1 text-muted-foreground">{deal.summary}</dd>}
              </dl>
            </section>

            <PortalSection deal={deal} busy={busy} run={run} />
          </div>
          <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 text-sm text-rose-400 hover:underline">
            <Trash2 size={14} /> এই কাজটা পুরো মুছে ফেলো
          </button>
        </TabsContent>

        <TabsContent value="timeline" className="mt-0 min-w-0">
          <section className="space-y-3 rounded-xl border border-border bg-card p-4">
            <h2 className="font-semibold">টাইমলাইন</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (await run(() => adminApi(`/api/admin/deals/${id}/notes`, { method: 'POST', body: JSON.stringify({ text: note }) }), 'নোট যোগ হলো')) setNote('');
              }}
              className="space-y-2"
            >
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={4000} placeholder="যেমন: ফোনে কথা হলো, ৫০% অগ্রিম পেলাম…" className={fieldClass} />
              <button disabled={busy || !note.trim()} className="rounded-lg border border-border px-3 py-1.5 text-sm disabled:opacity-50">
                নোট যোগ করো
              </button>
            </form>
            <ol className="space-y-3 border-l border-border pl-4">
              {deal.notes.map((item) => (
                <li key={item.id} className="group relative">
                  <span className="absolute -left-[1.3rem] top-1.5 size-2 rounded-full bg-muted-foreground" />
                  <p className="whitespace-pre-wrap text-sm">{item.text}</p>
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    {dateTime(item.createdAt)}
                    <button
                      type="button"
                      aria-label="নোট মুছো"
                      onClick={() => confirm('নোটটা মুছবে?') && void run(() => adminApi(`/api/admin/deals/${id}/notes/${item.id}`, { method: 'DELETE' }), 'নোট মুছলো')}
                      className="opacity-60 hover:text-rose-400 hover:opacity-100"
                    >
                      <Trash2 size={12} />
                    </button>
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </TabsContent>
      </Tabs>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent className="admin-root dark max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>ক্লায়েন্ট আর কাজের তথ্য</DialogTitle>
            <DialogDescription>নাম, যোগাযোগ, বাজেট আর নোট।</DialogDescription>
          </DialogHeader>
          <DealForm
            initial={fields(deal)}
            submitLabel="সেভ করো"
            busy={busy}
            onCancel={() => setEditing(false)}
            onSubmit={async (values: DealInput) => {
              if (
                deal.portalInvitedAt &&
                ['proposal', 'confirmed', 'in_progress', 'delivered'].includes(deal.status) &&
                values.clientEmail?.trim().toLowerCase() !== (deal.clientEmail ?? '').toLowerCase() &&
                values.clientEmail?.trim() &&
                !confirm(`নতুন ইমেইল ${values.clientEmail.trim()}-এ নতুন পাসওয়ার্ডসহ login মেইল যাবে। সেভ করবে?`)
              )
                return;
              if (await run(() => saveDeal(values), 'সেভ হলো')) setEditing(false);
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={cancelReason !== null} onOpenChange={(open) => !open && setCancelReason(null)}>
        <DialogContent className="admin-root dark sm:max-w-md">
          <DialogHeader>
            <DialogTitle>কাজটা বাতিল?</DialogTitle>
            <DialogDescription>কেন বাতিল হলো, এক লাইনে লেখো।</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (cancelReason?.trim() && (await changeStatus('cancelled', cancelReason))) setCancelReason(null);
            }}
            className="space-y-4"
          >
            <input autoFocus value={cancelReason ?? ''} onChange={(e) => setCancelReason(e.target.value)} maxLength={500} placeholder="যেমন: বাজেট মেলেনি" className={fieldClass} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCancelReason(null)} className="rounded-lg border border-border px-4 py-2 text-sm">না</button>
              <button disabled={busy || !cancelReason?.trim()} className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">বাতিল করো</button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogContent className="admin-root dark sm:max-w-md">
          <DialogHeader>
            <DialogTitle>&ldquo;{deal.title}&rdquo; মুছে ফেলবে?</DialogTitle>
            <DialogDescription>
              ক্লায়েন্টের তথ্য, টাইমলাইন আর proposal সব মুছে যাবে, ফেরানো যাবে না। জমা নেওয়া টাকা হিসাবের আয়ে থেকে যাবে; ভুল জমা থাকলে আগে সেটা মুছে নাও। শুধু বাতিল হয়ে থাকলে মোছার বদলে Cancelled-এ রাখাই ভালো। Proposal-এর ছবিগুলো Projects-এর &ldquo;Unused uploads&rdquo;-এ চলে যাবে।
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-lg border border-border px-4 py-2 text-sm">না</button>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await adminApi(`/api/admin/deals/${id}`, { method: 'DELETE' });
                  toast.success('মুছে ফেলা হলো');
                  router.replace('/admin/clients');
                } catch (e) {
                  toast.error((e as Error).message);
                  setBusy(false);
                }
              }}
              className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              মুছে ফেলো
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
