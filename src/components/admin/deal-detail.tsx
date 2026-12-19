'use client';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowLeft, Mail, MessageCircle, Pencil, Phone, Trash2 } from 'lucide-react';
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
import { adminApi } from './api';
import { DealForm, fieldClass, type DealFields } from './deal-form';

// Quill touches `document`, so it loads in the browser only.
const ProposalEditor = dynamic(() => import('./proposal-editor'), {
  ssr: false,
  loading: () => <p className="text-sm text-muted-foreground">Editor লোড হচ্ছে…</p>,
});

type Note = { id: string; text: string; createdAt: string };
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

function ProposalSection({ deal }: { deal: Deal }) {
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
        <ProposalEditor initialContent={proposal.content} onChange={(content) => set('content', content)} uploadImage={uploadImage} />
        <button disabled={saving || !dirty} className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50">
          {saving ? 'সেভ হচ্ছে…' : 'Proposal সেভ করো'}
        </button>
      </form>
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
    run(() => adminApi(`/api/admin/deals/${id}/status`, { method: 'PUT', body: JSON.stringify({ status, cancelReason: reason }) }), `${STATUS_INFO[status].label}-এ নেওয়া হলো`);

  // The API takes the whole form, so a quick email/phone is sent with the rest unchanged.
  const saveContact = (change: Partial<DealFields>) =>
    run(() => adminApi(`/api/admin/deals/${id}`, { method: 'PUT', body: JSON.stringify({ ...fields(deal!), ...change }) }), 'যোগ হলো');

  if (error) return <p role="alert" className="text-sm text-red-400">{error}</p>;
  if (!deal) return <p role="status" className="text-sm text-muted-foreground">লোড হচ্ছে…</p>;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href="/admin/clients" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft size={15} /> Clients
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-3xl font-bold break-words">{deal.title}</h1>
            <p className="text-sm text-muted-foreground">
              {deal.clientName}
              {deal.company ? ` · ${deal.company}` : ''}
              {deal.source ? ` · ${deal.source}` : ''}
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

      <div className="grid gap-6 xl:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">ক্লায়েন্ট</h2>
              <button type="button" onClick={() => setEditing(true)} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                <Pencil size={13} /> বদলাও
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

          <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 text-sm text-rose-400 hover:underline">
            <Trash2 size={14} /> এই কাজটা পুরো মুছে ফেলো
          </button>
        </div>

        <ProposalSection deal={deal} />
      </div>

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
              if (await run(() => adminApi(`/api/admin/deals/${id}`, { method: 'PUT', body: JSON.stringify(values) }), 'সেভ হলো')) setEditing(false);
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
              ক্লায়েন্টের তথ্য, টাইমলাইন আর proposal সব মুছে যাবে, ফেরানো যাবে না। শুধু বাতিল হয়ে থাকলে মোছার বদলে Cancelled-এ রাখাই ভালো। Proposal-এর ছবিগুলো Projects-এর &ldquo;Unused uploads&rdquo;-এ চলে যাবে।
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
