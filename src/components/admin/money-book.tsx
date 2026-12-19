'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, ListPlus, Save, Settings2 } from 'lucide-react';
import { FINANCE_KINDS, KIND_INFO, parseAmount, taka, todayInDhaka, type FinanceKind, type Side } from '@/lib/finance';
import { adminApi } from './api';
import { fieldClass } from './deal-form';
import MoneyCategories, { type Category } from './money-categories';

type Book = {
  date: string;
  month: string;
  categories: Category[];
  day: { note: string; values: { categoryId: string; side: Side; amount: number }[] };
  summary: {
    totals: Record<FinanceKind, { in: number; out: number }>;
    left: number;
    byCategory: Record<string, number>;
    days: { day: string; expense: number; income: number }[];
  };
  balance: Record<string, number>;
};

const key = (categoryId: string, side: Side) => `${categoryId}:${side}`;
const shiftDay = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const longDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('bn-BD', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const monthName = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('bn-BD', { timeZone: 'UTC', month: 'long', year: 'numeric' });
const shortDay = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('bn-BD', { timeZone: 'UTC', day: 'numeric', month: 'short', weekday: 'short' });

/**
 * The money book: pick a day, type the amounts next to each category, save once. Below, the
 * month at a glance and what is still owed or saved.
 */
export default function MoneyBook() {
  const [date, setDate] = useState(todayInDhaka);
  const [book, setBook] = useState<Book | null>(null);
  const [error, setError] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [note, setNote] = useState('');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [managing, setManaging] = useState(false);

  const load = useCallback((which: string, keepTyping = false) => {
    adminApi<Book>(`/api/admin/finance?date=${which}`)
      .then((data) => {
        setBook(data);
        setError('');
        if (!keepTyping) {
          setValues(Object.fromEntries(data.day.values.map((value) => [key(value.categoryId, value.side), String(value.amount)])));
          setNote(data.day.note);
          setDirty(false);
        }
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(() => load(date), [load, date]);

  // Typed but not saved: ask before leaving the page.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const goTo = (next: string) => {
    if (next === date) return;
    if (dirty && !confirm('এই দিনের হিসাব সেভ করা হয়নি। ছেড়ে যাবে?')) return;
    setDirty(false);
    setDate(next);
  };

  const live = useMemo(() => (book?.categories ?? []).filter((category) => !category.archived), [book]);
  const bad = Object.entries(values).filter(([, text]) => Number.isNaN(parseAmount(text))).map(([k]) => k);
  const sum = (kind: FinanceKind, side: Side) =>
    live.filter((c) => c.kind === kind).reduce((total, c) => total + (parseAmount(values[key(c.id, side)] ?? '') || 0), 0);

  async function save() {
    if (!book || saving) return;
    if (bad.length) {
      toast.error('কিছু ঘরে সংখ্যা ঠিক নেই (লাল ঘরগুলো)।');
      return;
    }
    setSaving(true);
    try {
      await adminApi('/api/admin/finance/day', {
        method: 'PUT',
        body: JSON.stringify({
          date,
          note,
          values: live.flatMap((c) =>
            KIND_INFO[c.kind].sides
              .map(({ side }) => ({ categoryId: c.id, side, amount: parseAmount(values[key(c.id, side)] ?? '') || 0 }))
              .filter((value) => value.amount > 0),
          ),
        }),
      });
      setDirty(false);
      toast.success(`${shortDay(date)}-এর হিসাব সেভ হলো`);
      load(date);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const today = todayInDhaka();
  const s = book?.summary;
  return (
    <div className="space-y-6 pb-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">হিসাব</h1>
          <p className="text-sm text-muted-foreground">রাতে একবার বসে দিনের সব অঙ্ক বসাও, তারপর সেভ। বাংলা অঙ্কেও লেখা যায়।</p>
        </div>
        <button type="button" onClick={() => setManaging(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted">
          <Settings2 size={15} /> ক্যাটাগরি
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-label="আগের দিন" onClick={() => goTo(shiftDay(date, -1))} className="rounded-lg border border-border p-2 hover:bg-muted">
          <ChevronLeft size={16} />
        </button>
        <input type="date" value={date} max={today} onChange={(e) => e.target.value && goTo(e.target.value)} className={`${fieldClass} !w-auto`} />
        <button type="button" aria-label="পরের দিন" disabled={date >= today} onClick={() => goTo(shiftDay(date, 1))} className="rounded-lg border border-border p-2 hover:bg-muted disabled:opacity-40">
          <ChevronRight size={16} />
        </button>
        {date !== today && (
          <button type="button" onClick={() => goTo(today)} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted">
            আজ
          </button>
        )}
        <span className="text-sm font-medium">{longDate(date)}</span>
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {!book && !error && <p role="status" className="text-sm text-muted-foreground">লোড হচ্ছে…</p>}

      {book && s && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: `${monthName(book.month)}-এর আয়`, value: s.totals.income.in, text: KIND_INFO.income.text },
              { label: 'খরচ', value: s.totals.expense.in, text: KIND_INFO.expense.text },
              { label: 'জমা (জমালাম − তুললাম)', value: s.totals.saving.in - s.totals.saving.out, text: KIND_INFO.saving.text },
              // Borrowed money is not counted here: it is owed, shown under দেনা.
              { label: 'আয় থেকে থাকল (আয় − খরচ − জমা)', value: s.left, text: s.left < 0 ? 'text-rose-300' : 'text-foreground' },
            ].map((card) => (
              <div key={card.label} className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">{card.label}</p>
                <p className={`mt-1 text-2xl font-bold ${card.text}`}>{taka(card.value)}</p>
              </div>
            ))}
          </div>

          {!book.categories.length ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center">
              <p className="font-medium">এখনো কোনো ক্যাটাগরি নেই</p>
              <p className="mt-1 text-sm text-muted-foreground">বাজার, যাতায়াত, ক্লায়েন্ট পেমেন্টের মতো কিছু দিয়ে শুরু করো, পরে নিজের মতো বদলে নিও।</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await adminApi('/api/admin/finance/categories', { method: 'POST', body: JSON.stringify({ starter: true }) });
                      load(date, true);
                    } catch (e) {
                      toast.error((e as Error).message);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
                >
                  <ListPlus size={15} /> শুরুর ক্যাটাগরি যোগ করো
                </button>
                <button type="button" onClick={() => setManaging(true)} className="rounded-lg border border-border px-4 py-2 text-sm">
                  নিজে বানাও
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {FINANCE_KINDS.map((kind) => {
                const info = KIND_INFO[kind];
                const rows = live.filter((c) => c.kind === kind);
                return (
                  <section key={kind} className={`rounded-xl border border-t-4 border-border p-4 ${info.tone}`}>
                    <div className="mb-3 flex items-baseline justify-between gap-2">
                      <h2 className={`text-lg font-semibold ${info.text}`}>{info.label}</h2>
                      <span className="text-xs text-muted-foreground">{info.hint}</span>
                    </div>
                    {info.sides.length > 1 && rows.length > 0 && (
                      <div className="mb-1 grid grid-cols-[minmax(0,1fr)_6.5rem_6.5rem] gap-2 text-xs text-muted-foreground">
                        <span />
                        {info.sides.map((side) => (
                          <span key={side.side} className="text-right">{side.label}</span>
                        ))}
                      </div>
                    )}
                    <div className="space-y-2">
                      {rows.map((category) => (
                        <div key={category.id} className={`grid items-center gap-2 ${info.sides.length > 1 ? 'grid-cols-[minmax(0,1fr)_6.5rem_6.5rem]' : 'grid-cols-[minmax(0,1fr)_8rem]'}`}>
                          <label htmlFor={key(category.id, 'in')} className="min-w-0 truncate text-sm">
                            {category.name}
                            {(kind === 'saving' || kind === 'debt') && book.balance[category.id] ? (
                              <span className="ml-1.5 text-xs text-muted-foreground">
                                ({kind === 'debt' ? 'বাকি' : 'আছে'} {taka(book.balance[category.id])})
                              </span>
                            ) : null}
                          </label>
                          {info.sides.map((side) => {
                            const k = key(category.id, side.side);
                            return (
                              <input
                                key={k}
                                id={side.side === 'in' ? k : undefined}
                                aria-label={`${category.name} ${side.label}`}
                                inputMode="decimal"
                                autoComplete="off"
                                value={values[k] ?? ''}
                                placeholder="০"
                                onChange={(e) => {
                                  setValues((current) => ({ ...current, [k]: e.target.value }));
                                  setDirty(true);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void save();
                                }}
                                className={`${fieldClass} py-1.5 text-right tabular-nums ${bad.includes(k) ? 'border-rose-400 ring-1 ring-rose-400' : ''}`}
                              />
                            );
                          })}
                        </div>
                      ))}
                      {!rows.length && (
                        <button type="button" onClick={() => setManaging(true)} className="text-sm text-muted-foreground underline">
                          {kind === 'debt' ? 'কার কাছে দেনা, তার নাম যোগ করো' : `${info.label}-এর ক্যাটাগরি যোগ করো`}
                        </button>
                      )}
                    </div>
                    {rows.length > 0 && (
                      <p className="mt-3 border-t border-border pt-2 text-right text-sm">
                        {info.sides.map((side, index) => (
                          <span key={side.side}>
                            {index ? ' · ' : ''}
                            {side.label}: <strong>{taka(sum(kind, side.side))}</strong>
                          </span>
                        ))}
                      </p>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          <label className="block space-y-1.5">
            <span className="text-sm font-medium">দিনের নোট</span>
            <textarea
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                setDirty(true);
              }}
              rows={2}
              maxLength={2000}
              placeholder="মনে রাখার মতো কিছু (ঐচ্ছিক)"
              className={fieldClass}
            />
          </label>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-border bg-card p-4">
              <h2 className="mb-3 font-semibold">{monthName(book.month)}: কোথায় কত খরচ</h2>
              {(() => {
                const rows = book.categories
                  .filter((c) => c.kind === 'expense' && s.byCategory[c.id])
                  .map((c) => ({ name: c.name, amount: s.byCategory[c.id] }))
                  .sort((a, b) => b.amount - a.amount);
                const top = rows[0]?.amount || 1;
                return rows.length ? (
                  <ul className="space-y-2">
                    {rows.map((row) => (
                      <li key={row.name} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span>{row.name}</span>
                          <span className="tabular-nums">{taka(row.amount)}</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-rose-400" style={{ width: `${(row.amount / top) * 100}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">এই মাসে এখনো খরচ লেখা হয়নি।</p>
                );
              })()}
            </section>

            <section className="space-y-4 rounded-xl border border-border bg-card p-4">
              <div>
                <h2 className="mb-2 font-semibold">দেনা আর জমা (এখন পর্যন্ত)</h2>
                {(() => {
                  const rows = book.categories.filter((c) => (c.kind === 'debt' || c.kind === 'saving') && book.balance[c.id]);
                  return rows.length ? (
                    <ul className="space-y-1 text-sm">
                      {rows.map((c) => (
                        <li key={c.id} className="flex justify-between">
                          <span>
                            {c.name} <span className="text-xs text-muted-foreground">({KIND_INFO[c.kind].label})</span>
                          </span>
                          <span className={`tabular-nums ${c.kind === 'debt' ? 'text-amber-300' : 'text-sky-300'}`}>{taka(book.balance[c.id])}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">কোনো দেনা বা জমা বাকি নেই।</p>
                  );
                })()}
              </div>
              <div>
                <h2 className="mb-2 font-semibold">এই মাসের দিনগুলো</h2>
                {s.days.length ? (
                  <ul className="max-h-60 space-y-1 overflow-y-auto text-sm">
                    {s.days.map((row) => (
                      <li key={row.day}>
                        <button type="button" onClick={() => goTo(row.day)} className={`flex w-full justify-between rounded px-1.5 py-1 hover:bg-muted ${row.day === date ? 'bg-muted' : ''}`}>
                          <span>{shortDay(row.day)}</span>
                          <span className="tabular-nums">
                            <span className={KIND_INFO.income.text}>+{taka(row.income)}</span> <span className={KIND_INFO.expense.text}>−{taka(row.expense)}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">এই মাসে এখনো কিছু লেখা হয়নি।</p>
                )}
              </div>
            </section>
          </div>
        </>
      )}

      {book && book.categories.length > 0 && (
        <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur">
          <span className="text-sm text-muted-foreground">
            {shortDay(date)} · খরচ <strong className={KIND_INFO.expense.text}>{taka(sum('expense', 'in'))}</strong> · আয় <strong className={KIND_INFO.income.text}>{taka(sum('income', 'in'))}</strong>
            {dirty && <span className="ml-2 text-amber-300">সেভ করা হয়নি</span>}
          </span>
          <button
            type="button"
            onClick={() => void save()}
            disabled={saving || !dirty}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            <Save size={15} /> {saving ? 'সেভ হচ্ছে…' : 'সেভ করো'}
          </button>
        </div>
      )}

      <MoneyCategories
        open={managing}
        onOpenChange={setManaging}
        categories={book?.categories ?? []}
        onChanged={() => load(date, true)}
      />
    </div>
  );
}
