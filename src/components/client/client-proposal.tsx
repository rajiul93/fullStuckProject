'use client';
import { FormEvent, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowLeft, Lock, Pencil } from 'lucide-react';
import { CURRENCIES, money, type Currency } from '@/lib/deals';
import { CLIENT_EDIT_REQUEST_LABEL, CLIENT_STATUS_LABEL } from '@/lib/portal';
import type { getClientDeal } from '@/lib/server/portal';
import { clientApi } from './api';
import ClientQuestions from './client-questions';

// Quill touches `document`, so it loads in the browser only.
const ProposalEditor = dynamic(() => import('@/components/admin/proposal-editor'), {
  ssr: false,
  loading: () => <p className="text-sm text-muted-foreground">Loading…</p>,
});

type Deal = Awaited<ReturnType<typeof getClientDeal>>;
type Draft = { price: number | null; currency: Currency; advancePercent: number | null; deadline: string | null; content: string };

const field = 'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm';
const longDate = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', { dateStyle: 'long' });
const dateTime = (iso: string) => new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

function Facts({ proposal }: { proposal: NonNullable<Deal['proposal']> }) {
  const currency = proposal.currency as Currency;
  const advance = proposal.price != null && proposal.advancePercent != null ? (proposal.price * proposal.advancePercent) / 100 : null;
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-border bg-card p-4">
        <dt className="text-xs text-muted-foreground">Price</dt>
        <dd className="text-xl font-semibold">{money(proposal.price, currency)}</dd>
      </div>
      <div className="rounded-xl border border-border bg-card p-4">
        <dt className="text-xs text-muted-foreground">Advance{proposal.advancePercent != null ? ` (${proposal.advancePercent}%)` : ''}</dt>
        <dd className="text-xl font-semibold">{money(advance, currency)}</dd>
      </div>
      <div className="rounded-xl border border-border bg-card p-4">
        <dt className="text-xs text-muted-foreground">Deadline</dt>
        <dd className="text-xl font-semibold">{proposal.deadline ? longDate(proposal.deadline) : '—'}</dd>
      </div>
    </dl>
  );
}

/** The client's edit, once the owner approved their request: the whole proposal, saved once. */
function EditProposal({ deal, onSaved, onCancel }: { deal: Deal; onSaved: () => void; onCancel: () => void }) {
  const [draft, setDraft] = useState<Draft>({
    price: deal.proposal?.price ?? null,
    currency: (deal.proposal?.currency as Currency) ?? 'BDT',
    advancePercent: deal.proposal?.advancePercent ?? null,
    deadline: deal.proposal?.deadline ?? null,
    content: deal.proposal?.content ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState('');
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  async function uploadImage(file: File) {
    const form = new FormData();
    form.append('file', file);
    const { image } = await clientApi<{ image: { url: string } }>(`/api/client/deals/${deal.id}/images`, { method: 'POST', body: form });
    return image.url;
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!confirm('Submit your changes for review? The proposal updates once they are accepted.')) return;
    setSaving(true);
    try {
      await clientApi(`/api/client/deals/${deal.id}/proposal`, { method: 'PUT', body: JSON.stringify({ ...draft, note }) });
      toast.success('Submitted for review. The proposal updates once your changes are accepted.');
      onSaved();
    } catch (e) {
      toast.error((e as Error).message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4 rounded-xl border border-primary/50 bg-card p-4 md:p-6">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Pencil size={16} /> Edit your proposal
        </h2>
        <p className="text-sm text-muted-foreground">Change anything you need, then submit it for review. The proposal updates once your changes are accepted.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block space-y-1.5 lg:col-span-2">
          <span className="text-sm font-medium">Price</span>
          <div className="flex gap-2">
            <select value={draft.currency} onChange={(e) => set('currency', e.target.value as Currency)} className={`${field} !w-24`}>
              {CURRENCIES.map((currency) => (
                <option key={currency}>{currency}</option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              step="0.01"
              value={draft.price ?? ''}
              onChange={(e) => set('price', e.target.value === '' ? null : Number(e.target.value))}
              className={field}
            />
          </div>
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Advance %</span>
          <input
            type="number"
            min={0}
            max={100}
            value={draft.advancePercent ?? ''}
            onChange={(e) => set('advancePercent', e.target.value === '' ? null : Math.round(Number(e.target.value)))}
            className={field}
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">Deadline</span>
          <input type="date" value={draft.deadline ?? ''} onChange={(e) => set('deadline', e.target.value || null)} className={field} />
        </label>
      </div>
      <ProposalEditor
        initialContent={draft.content}
        onChange={(content) => set('content', content)}
        uploadImage={uploadImage}
        reportInitial
        placeholder="Requirements, scope, milestones…"
      />
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">What did you change? (optional)</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={2000} placeholder="e.g. Lowered the budget and added a blog page" className={field} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button disabled={saving} className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50">
          {saving ? 'Submitting…' : 'Submit for review'}
        </button>
        <button type="button" disabled={saving} onClick={onCancel} className="rounded-lg border border-border px-5 py-2.5 text-sm disabled:opacity-50">
          Cancel
        </button>
      </div>
    </form>
  );
}

/** What the client submitted before and what became of it. */
function Submissions({ deal }: { deal: Deal }) {
  if (!deal.editRequests.length) return null;
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4 md:p-6">
      <h2 className="text-lg font-semibold">Your changes</h2>
      <ul className="space-y-2">
        {deal.editRequests.map((request) => (
          <li key={request.id} className="rounded-lg border border-border p-3 text-sm">
            <p className="whitespace-pre-wrap">{request.message}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {dateTime(request.createdAt)} ·{' '}
              <span className={request.status === 'done' ? 'text-primary' : request.status === 'submitted' ? 'text-amber-400' : ''}>
                {CLIENT_EDIT_REQUEST_LABEL[request.status]}
              </span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * The client's view of one proposal: read only, with an Edit button. Their edit is submitted for
 * review and changes nothing until the owner accepts it; one waits at a time.
 */
export default function ClientProposal({ deal }: { deal: Deal }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const waiting = !deal.canEdit;
  // Remount the editors when the saved proposal changes.
  const version = deal.proposal?.updatedAt ?? '';

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href="/client" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft size={15} /> All proposals
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold break-words">{deal.title}</h1>
            <p className="text-sm text-muted-foreground">
              {CLIENT_STATUS_LABEL[deal.status]}
              {deal.proposal && ` · Updated ${dateTime(deal.proposal.updatedAt)}`}
            </p>
          </div>
          {!editing && deal.canEdit && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            >
              <Pencil size={14} /> Edit proposal
            </button>
          )}
        </div>
        {waiting && (
          <p className="rounded-lg border border-amber-400/50 bg-amber-400/10 px-3 py-2 text-sm text-amber-200">
            Your changes are waiting for review. You can edit again once they are accepted or declined.
          </p>
        )}
      </div>

      {!editing && <ClientQuestions dealId={deal.id} inquiries={deal.inquiries} />}

      {editing ? (
        <EditProposal
          key={version}
          deal={deal}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            router.refresh();
          }}
        />
      ) : deal.proposal ? (
        <>
          <Facts proposal={deal.proposal} />
          <section className="space-y-3 rounded-xl border border-border bg-card p-4 md:p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              Proposal <Lock size={14} className="text-muted-foreground" aria-label="Read only" />
            </h2>
            <ProposalEditor key={version} initialContent={deal.proposal.content} readOnly />
          </section>
        </>
      ) : (
        <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">The proposal details are being written. Please check back soon.</p>
      )}

      <Submissions deal={deal} />
    </div>
  );
}
