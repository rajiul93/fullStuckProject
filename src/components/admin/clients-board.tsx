'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { CalendarClock, GripVertical, MessageSquareText, Plus, Search } from 'lucide-react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DEAL_STATUSES, money, STATUS_INFO, type Currency, type DealInput, type DealStatus } from '@/lib/deals';
import { adminApi, inviteNotice } from './api';
import { DealForm, emptyDeal, fieldClass } from './deal-form';

type BoardDeal = {
  id: string;
  title: string;
  clientName: string;
  company: string | null;
  source: string | null;
  budget: string | null;
  status: DealStatus;
  statusChangedAt: string;
  proposal: { price: number | null; currency: Currency; deadline: string | null; status: string } | null;
  _count: { notes: number };
};
type Board = {
  deals: BoardDeal[];
  summary: {
    open: number;
    active: number;
    won: Record<Currency, number>;
    dueSoon: { id: string; title: string; deadline: string; overdue: boolean }[];
  };
};

const shortDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

function DealCard({ deal }: { deal: BoardDeal }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, isDragging } = useDraggable({ id: deal.id });
  const today = new Date().toISOString().slice(0, 10);
  const late = deal.proposal?.deadline && deal.proposal.deadline < today && (deal.status === 'confirmed' || deal.status === 'in_progress');
  return (
    <div
      ref={setNodeRef}
      style={transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined}
      className={`rounded-lg border border-l-4 border-border bg-background p-3 shadow-sm ${STATUS_INFO[deal.status].card} ${isDragging ? 'z-10 opacity-80 ring-2 ring-primary' : ''}`}
      {...listeners}
    >
      <div className="flex items-start justify-between gap-2">
        <Link href={`/admin/clients/${deal.id}`} className="min-w-0 break-words font-medium leading-snug hover:underline" onPointerDown={(e) => e.stopPropagation()}>
          {deal.title}
        </Link>
        {/* The mouse can drag any empty part of the card; touch and keyboard use this grip. */}
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          aria-label={`${deal.title}: অন্য ধাপে নাও`}
          title="ধরে টেনে অন্য ধাপে নাও"
          className={`-mr-1 -mt-1 shrink-0 touch-none rounded-md border border-border p-1.5 text-muted-foreground hover:border-primary hover:text-primary ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
          <GripVertical size={16} />
        </button>
      </div>
      <p className="mt-1 truncate text-xs text-muted-foreground">
        {deal.clientName}
        {deal.company ? ` · ${deal.company}` : ''}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {deal.proposal?.price != null ? (
          <span className="font-medium text-foreground">{money(deal.proposal.price, deal.proposal.currency)}</span>
        ) : deal.budget ? (
          <span>~{deal.budget}</span>
        ) : null}
        {deal.proposal?.deadline && (
          <span className={`inline-flex items-center gap-1 ${late ? 'text-rose-400' : ''}`}>
            <CalendarClock size={12} /> {shortDate(deal.proposal.deadline)}
          </span>
        )}
        {deal._count.notes > 0 && (
          <span className="inline-flex items-center gap-1">
            <MessageSquareText size={12} /> {deal._count.notes}
          </span>
        )}
        {deal.source && <span>{deal.source}</span>}
      </div>
    </div>
  );
}

function Column({ status, deals }: { status: DealStatus; deals: BoardDeal[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const info = STATUS_INFO[status];
  return (
    <section
      ref={setNodeRef}
      aria-label={info.label}
      className={`flex min-w-0 snap-start flex-col rounded-xl border border-t-4 p-2.5 ${info.column} ${isOver ? 'border-primary ring-1 ring-primary' : 'border-border'}`}
    >
      <header className="mb-2 flex items-center justify-between px-1">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <span className={`size-2 rounded-full ${info.tone}`} /> {info.label}
        </span>
        <span className="text-xs text-muted-foreground">{deals.length}</span>
      </header>
      <div className="flex min-h-24 flex-col gap-2">
        {deals.map((deal) => (
          <DealCard key={deal.id} deal={deal} />
        ))}
        {!deals.length && <p className="px-1 py-6 text-center text-xs text-muted-foreground">{info.hint}</p>}
      </div>
    </section>
  );
}

/** Clients: every piece of work as a card, dragged from Lead to Delivered (or Cancelled). */
export default function ClientsBoard() {
  const router = useRouter();
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState<{ id: string; reason: string } | null>(null);

  const load = useCallback(() => {
    adminApi<Board>('/api/admin/deals')
      .then((data) => {
        setBoard(data);
        setError('');
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (board?.deals ?? []).filter(
      (deal) => !q || [deal.title, deal.clientName, deal.company].some((value) => value?.toLowerCase().includes(q)),
    );
  }, [board, query]);

  async function move(id: string, status: DealStatus, cancelReason?: string) {
    const before = board;
    setBoard((current) => current && { ...current, deals: current.deals.map((deal) => (deal.id === id ? { ...deal, status } : deal)) });
    try {
      const { invite } = await adminApi<{ invite: { sent: boolean; message: string } | null }>(`/api/admin/deals/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, cancelReason }),
      });
      toast.success(`${STATUS_INFO[status].label}-এ নেওয়া হলো`);
      inviteNotice(invite, toast);
      load();
    } catch (e) {
      setBoard(before);
      toast.error((e as Error).message);
    }
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over) return;
    const deal = board?.deals.find((item) => item.id === active.id);
    const status = over.id as DealStatus;
    if (!deal || deal.status === status) return;
    if (status === 'cancelled') setCancelling({ id: deal.id, reason: '' });
    else void move(deal.id, status);
  }

  async function create(fields: DealInput) {
    setBusy(true);
    try {
      const { deal } = await adminApi<{ deal: { id: string } }>('/api/admin/deals', { method: 'POST', body: JSON.stringify(fields) });
      toast.success('Lead যোগ হলো');
      setCreating(false);
      router.push(`/admin/clients/${deal.id}`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const s = board?.summary;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Clients</h1>
          <p className="text-sm text-muted-foreground">Lead থেকে Delivered পর্যন্ত সব কাজ। কার্ড টেনে অন্য ধাপে নাও, খুলে proposal লেখো।</p>
        </div>
        <button type="button" onClick={() => setCreating(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          <Plus size={16} /> নতুন lead
        </button>
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      {s && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">চলমান lead</p>
            <p className="mt-1 text-2xl font-bold">{s.open}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">হাতে থাকা কাজ</p>
            <p className="mt-1 text-2xl font-bold">{s.active}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Confirmed কাজের মোট দাম</p>
            <p className="mt-1 text-lg font-bold">
              {money(s.won.BDT, 'BDT')} <span className="text-muted-foreground">·</span> {money(s.won.USD, 'USD')}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">সামনের ৭ দিনের deadline</p>
            {s.dueSoon.length ? (
              <ul className="mt-1 space-y-0.5 text-sm">
                {s.dueSoon.slice(0, 3).map((item) => (
                  <li key={item.id} className="truncate">
                    <Link href={`/admin/clients/${item.id}`} className={`hover:underline ${item.overdue ? 'text-rose-400' : ''}`}>
                      {shortDate(item.deadline)} · {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">কিছু নেই</p>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label className="relative w-full max-w-xs">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="কাজ, ক্লায়েন্ট বা কোম্পানি খোঁজো" className={`${fieldClass} pl-8`} />
        </label>
      </div>

      {!board && !error ? (
        <p role="status" className="text-sm text-muted-foreground">লোড হচ্ছে…</p>
      ) : (
        <DndContext sensors={sensors} onDragEnd={onDragEnd}>
          {/* All seven steps in one row, sharing the width; narrow screens scroll sideways. */}
          <div className="-mx-1 grid snap-x auto-cols-[minmax(10.5rem,1fr)] grid-flow-col gap-3 overflow-x-auto px-1 pb-3">
            {DEAL_STATUSES.map((status) => (
              <Column key={status} status={status} deals={visible.filter((deal) => deal.status === status)} />
            ))}
          </div>
        </DndContext>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="admin-root dark max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>নতুন lead</DialogTitle>
            <DialogDescription>ক্লায়েন্ট আর কাজের তথ্য। পরে খুলে বদলানো আর proposal লেখা যাবে।</DialogDescription>
          </DialogHeader>
          <DealForm initial={emptyDeal} submitLabel="Lead যোগ করো" busy={busy} onSubmit={create} onCancel={() => setCreating(false)} />
        </DialogContent>
      </Dialog>

      <Dialog open={cancelling !== null} onOpenChange={(open) => !open && setCancelling(null)}>
        <DialogContent className="admin-root dark sm:max-w-md">
          <DialogHeader>
            <DialogTitle>কাজটা বাতিল?</DialogTitle>
            <DialogDescription>কেন বাতিল হলো, এক লাইনে লেখো। পরে মনে রাখতে সুবিধা হবে।</DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!cancelling?.reason.trim()) return;
              void move(cancelling.id, 'cancelled', cancelling.reason);
              setCancelling(null);
            }}
            className="space-y-4"
          >
            <input
              autoFocus
              value={cancelling?.reason ?? ''}
              onChange={(e) => setCancelling((current) => current && { ...current, reason: e.target.value })}
              maxLength={500}
              placeholder="যেমন: বাজেট মেলেনি"
              className={fieldClass}
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCancelling(null)} className="rounded-lg border border-border px-4 py-2 text-sm">না</button>
              <button disabled={!cancelling?.reason.trim()} className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">বাতিল করো</button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
