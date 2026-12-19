'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FINANCE_KINDS, KIND_INFO, type FinanceKind } from '@/lib/finance';
import { adminApi } from './api';
import { fieldClass } from './deal-form';

export type Category = { id: string; name: string; kind: FinanceKind; sortOrder: number; archived: boolean };

function Row({ category, first, last, onChanged, onMove }: { category: Category; first: boolean; last: boolean; onChanged: () => void; onMove: (direction: -1 | 1) => void }) {
  const [name, setName] = useState(category.name);
  const call = async (path: string, init: RequestInit, done?: string) => {
    try {
      await adminApi(path, init);
      if (done) toast.success(done);
      onChanged();
    } catch (e) {
      toast.error((e as Error).message);
      setName(category.name);
    }
  };
  const rename = () => {
    const next = name.trim();
    if (!next || next === category.name) return setName(category.name);
    void call(`/api/admin/finance/categories/${category.id}`, { method: 'PUT', body: JSON.stringify({ name: next }) });
  };
  return (
    <li className={`flex items-center gap-1.5 ${category.archived ? 'opacity-50' : ''}`}>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={rename}
        onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        maxLength={60}
        aria-label="ক্যাটাগরির নাম"
        className={`${fieldClass} min-w-0 flex-1 py-1.5`}
      />
      <button type="button" aria-label="উপরে" disabled={first} onClick={() => onMove(-1)} className="rounded p-1.5 hover:bg-muted disabled:opacity-30"><ArrowUp size={14} /></button>
      <button type="button" aria-label="নিচে" disabled={last} onClick={() => onMove(1)} className="rounded p-1.5 hover:bg-muted disabled:opacity-30"><ArrowDown size={14} /></button>
      <button
        type="button"
        aria-label={category.archived ? 'দেখাও' : 'লুকাও'}
        title={category.archived ? 'আবার দেখাও' : 'লুকাও (পুরনো হিসাব থাকবে)'}
        onClick={() => void call(`/api/admin/finance/categories/${category.id}`, { method: 'PUT', body: JSON.stringify({ archived: !category.archived }) }, category.archived ? 'আবার দেখানো হলো' : 'লুকানো হলো')}
        className="rounded p-1.5 hover:bg-muted"
      >
        {category.archived ? <Eye size={14} /> : <EyeOff size={14} />}
      </button>
      <button
        type="button"
        aria-label="মুছো"
        title="মুছো (শুধু যেটাতে কোনো হিসাব নেই)"
        onClick={() => confirm(`"${category.name}" মুছবে?`) && void call(`/api/admin/finance/categories/${category.id}`, { method: 'DELETE' }, 'মুছে ফেলা হলো')}
        className="rounded p-1.5 hover:bg-muted hover:text-rose-400"
      >
        <Trash2 size={14} />
      </button>
    </li>
  );
}

/** The owner's own categories per kind: add, rename, reorder, hide, or delete an unused one. */
export default function MoneyCategories({ open, onOpenChange, categories, onChanged }: { open: boolean; onOpenChange: (open: boolean) => void; categories: Category[]; onChanged: () => void }) {
  const [drafts, setDrafts] = useState<Record<FinanceKind, string>>({ expense: '', income: '', saving: '', debt: '' });

  async function add(kind: FinanceKind) {
    const name = drafts[kind].trim();
    if (!name) return;
    try {
      await adminApi('/api/admin/finance/categories', { method: 'POST', body: JSON.stringify({ kind, name }) });
      setDrafts((current) => ({ ...current, [kind]: '' }));
      onChanged();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  // Swaps the order with the neighbour: both get their new place.
  async function move(list: Category[], index: number, direction: -1 | 1) {
    const other = list[index + direction];
    if (!other) return;
    const a = list[index];
    try {
      await Promise.all([
        adminApi(`/api/admin/finance/categories/${a.id}`, { method: 'PUT', body: JSON.stringify({ sortOrder: index + direction }) }),
        adminApi(`/api/admin/finance/categories/${other.id}`, { method: 'PUT', body: JSON.stringify({ sortOrder: index }) }),
        // The rest keep their positions in order, so there are no ties left behind.
        ...list
          .map((c, i) => ({ c, i }))
          .filter(({ c, i }) => c.id !== a.id && c.id !== other.id && c.sortOrder !== i)
          .map(({ c, i }) => adminApi(`/api/admin/finance/categories/${c.id}`, { method: 'PUT', body: JSON.stringify({ sortOrder: i }) })),
      ]);
      onChanged();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="admin-root dark max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>ক্যাটাগরি</DialogTitle>
          <DialogDescription>দিনের হিসাবে কোন কোন ঘর থাকবে, নিজের মতো বানাও। হিসাব আছে এমন ক্যাটাগরি মোছা যায় না, লুকিয়ে রাখা যায়।</DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 sm:grid-cols-2">
          {FINANCE_KINDS.map((kind) => {
            const list = categories.filter((c) => c.kind === kind);
            return (
              <section key={kind} className={`rounded-xl border border-t-4 border-border p-3 ${KIND_INFO[kind].tone}`}>
                <h3 className={`mb-2 font-semibold ${KIND_INFO[kind].text}`}>{KIND_INFO[kind].label}</h3>
                <ul className="space-y-1.5">
                  {list.map((category, index) => (
                    <Row
                      key={`${category.id}:${category.name}`}
                      category={category}
                      first={index === 0}
                      last={index === list.length - 1}
                      onChanged={onChanged}
                      onMove={(direction) => void move(list, index, direction)}
                    />
                  ))}
                </ul>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void add(kind);
                  }}
                  className="mt-2 flex gap-1.5"
                >
                  <input
                    value={drafts[kind]}
                    onChange={(e) => setDrafts((current) => ({ ...current, [kind]: e.target.value }))}
                    maxLength={60}
                    placeholder={kind === 'debt' ? 'যার কাছে দেনা (যেমন: রহিম ভাই)' : 'নতুন ক্যাটাগরি'}
                    className={`${fieldClass} min-w-0 flex-1 py-1.5`}
                  />
                  <button disabled={!drafts[kind].trim()} aria-label="যোগ করো" className="rounded-lg bg-primary px-2.5 text-primary-foreground disabled:opacity-40">
                    <Plus size={16} />
                  </button>
                </form>
              </section>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
