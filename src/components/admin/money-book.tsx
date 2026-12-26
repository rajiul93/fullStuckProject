'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { CalendarDays, ChevronLeft, ChevronRight, ListPlus, Save, Settings2 } from 'lucide-react';
import { ENTRY_KINDS, KIND_INFO, parseAmount, parseEntry, taka, todayInDhaka, type FinanceKind, type Side } from '@/lib/finance';
import { adminApi } from './api';
import { fieldClass } from './deal-form';
import MoneyCategories, { type Category } from './money-categories';

type Book = {
  date: string;
  month: string;
  categories: Category[];
  day: { note: string; values: { categoryId: string; side: Side; amount: number; detail: string | null }[]; payments: { id: string; dealId: string | null; label: string; amount: number }[] };
  summary: {
    totals: Record<FinanceKind, { in: number; out: number }>;
    saved: number;
    byCategory: Record<string, number>;
    days: { day: string; expense: number; income: number; borrowed: number; repaid: number }[];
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
/** First day of the month before or after `date`'s month. */
const shiftMonth = (date: string, months: number) => {
  const d = new Date(`${date.slice(0, 7)}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
};
// Repaid has its own colour: on a phone the calendar shows colours without words.
const REPAID_TEXT = 'text-violet-300';
const bnNumber = (n: number) => n.toLocaleString('bn-BD');
// Bangladesh weeks start on Saturday.
const WEEKDAYS = ['শনি', 'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র'];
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
  // The month calendar first; a day opens the boxes to type into.
  const [view, setView] = useState<'month' | 'day'>('month');

  const load = useCallback((which: string, keepTyping = false) => {
    adminApi<Book>(`/api/admin/finance?date=${which}`)
      .then((data) => {
        setBook(data);
        setError('');
        if (!keepTyping) {
          setValues(Object.fromEntries(data.day.values.map((value) => [key(value.categoryId, value.side), value.detail ?? String(value.amount)])));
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
  // The month view never holds unsaved typing (leaving the day asks first), so a click just opens the day.
  const openDay = (day: string) => {
    setDate(day);
    setView('day');
  };
  const backToMonth = () => {
    if (dirty) {
      if (!confirm('এই দিনের হিসাব সেভ করা হয়নি। ছেড়ে যাবে?')) return;
      setDirty(false);
      load(date); // put back what was saved
    }
    setView('month');
  };

  const live = useMemo(() => (book?.categories ?? []).filter((category) => !category.archived), [book]);
  const bad = Object.entries(values).filter(([, text]) => Number.isNaN(parseAmount(text))).map(([k]) => k);
  const sum = (kind: FinanceKind, side: Side) =>
    live.filter((c) => c.kind === kind).reduce((total, c) => total + (parseAmount(values[key(c.id, side)] ?? '') || 0), 0);

  // Client payments come from the deal's জমা: shown and counted here, but changed there.
  const payments = book?.day.payments ?? [];
  const paidByClients = payments.reduce((total, payment) => total + payment.amount, 0);
  const dayTotal = (kind: FinanceKind, side: Side) => sum(kind, side) + (kind === 'income' ? paidByClients : 0);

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
              .map(({ side }) => ({ categoryId: c.id, side, ...parseEntry(values[key(c.id, side)] ?? '') }))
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

  // One amount box: wide enough for "fish 30 + egg 40"; a typed sum shows its total under it.
  const amountBox = (category: Category, side: Side, label: string) => {
    const k = key(category.id, side);
    const text = values[k] ?? '';
    const parsed = parseEntry(text);
    return (
      <div key={k} className="min-w-0">
        <input
          aria-label={`${category.name} ${label}`}
          inputMode="text"
          autoComplete="off"
          value={text}
          placeholder={KIND_INFO[category.kind].sides.length > 1 ? label : '০'}
          onChange={(e) => {
            setValues((current) => ({ ...current, [k]: e.target.value }));
            setDirty(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void save();
          }}
          className={`${fieldClass} py-1.5 text-right text-base tabular-nums ${bad.includes(k) ? 'border-rose-400 ring-1 ring-rose-400' : ''}`}
        />
        {parsed.detail && !Number.isNaN(parsed.amount) && <p className="mt-0.5 text-right text-[13px] text-muted-foreground">= {taka(parsed.amount)}</p>}
      </div>
    );
  };

  const expenseRows = book
    ? book.categories
        .filter((c) => c.kind === 'expense' && s?.byCategory[c.id])
        .map((c) => ({ name: c.name, amount: s!.byCategory[c.id] }))
        .sort((a, b) => b.amount - a.amount)
    : [];
  const balances = book ? book.categories.filter((c) => c.kind === 'debt' && book.balance[c.id]) : [];

  return (
    // On a computer the whole book fits one screen: long lists scroll inside their own box.
    <div className="flex flex-col gap-4 xl:h-[calc(100dvh-8.75rem)] xl:min-h-[36rem]">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-3xl font-bold">হিসাব</h1>
        {view === 'month' ? (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" aria-label="আগের মাস" onClick={() => goTo(shiftMonth(date, -1))} className="rounded-lg border border-border p-2 hover:bg-muted">
              <ChevronLeft size={16} />
            </button>
            <span className="min-w-28 text-center text-base font-semibold">{monthName(date.slice(0, 7))}</span>
            <button
              type="button"
              aria-label="পরের মাস"
              disabled={shiftMonth(date, 1) > today}
              onClick={() => goTo(shiftMonth(date, 1).slice(0, 7) === today.slice(0, 7) ? today : shiftMonth(date, 1))}
              className="rounded-lg border border-border p-2 hover:bg-muted disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
            {date.slice(0, 7) !== today.slice(0, 7) && (
              <button type="button" onClick={() => goTo(today)} className="rounded-lg border border-border px-3 py-1.5 text-base hover:bg-muted">
                এই মাস
              </button>
            )}
          </div>
        ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={backToMonth} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-base hover:bg-muted">
            <CalendarDays size={15} /> মাসের ক্যালেন্ডার
          </button>
          <button type="button" aria-label="আগের দিন" onClick={() => goTo(shiftDay(date, -1))} className="rounded-lg border border-border p-2 hover:bg-muted">
            <ChevronLeft size={16} />
          </button>
          <input type="date" value={date} max={today} onChange={(e) => e.target.value && goTo(e.target.value)} className={`${fieldClass} !w-auto py-1.5`} />
          <button type="button" aria-label="পরের দিন" disabled={date >= today} onClick={() => goTo(shiftDay(date, 1))} className="rounded-lg border border-border p-2 hover:bg-muted disabled:opacity-40">
            <ChevronRight size={16} />
          </button>
          {date !== today && (
            <button type="button" onClick={() => goTo(today)} className="rounded-lg border border-border px-3 py-1.5 text-base hover:bg-muted">
              আজ
            </button>
          )}
          <span className="text-base font-medium">{longDate(date)}</span>
        </div>
        )}
        <button type="button" onClick={() => setManaging(true)} className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-base hover:bg-muted">
          <Settings2 size={15} /> ক্যাটাগরি
        </button>
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-base text-red-300">{error}</p>}
      {!book && !error && <p role="status" className="text-base text-muted-foreground">লোড হচ্ছে…</p>}

      {book && s && (
        <>
          <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
            {[
              { label: `${monthName(book.month)}-এর আয়`, value: s.totals.income.in, text: KIND_INFO.income.text },
              { label: 'এই মাসের খরচ', value: s.totals.expense.in, text: KIND_INFO.expense.text },
              { label: 'এই মাসে দেনা শোধ', value: s.totals.debt.out, text: REPAID_TEXT },
              // Borrowed money is not counted here: it is owed, shown under দেনা.
              { label: 'জমা (আয় − খরচ − দেনা শোধ)', value: s.saved, text: s.saved < 0 ? 'text-rose-300' : KIND_INFO.saving.text },
            ].map((card) => (
              <div key={card.label} className="rounded-lg border border-border bg-card px-3 py-2">
                <p className="truncate text-[13px] text-muted-foreground">{card.label}</p>
                <p className={`text-xl font-bold leading-tight ${card.text}`}>{taka(card.value)}</p>
              </div>
            ))}
          </div>

          {!book.categories.length ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center">
              <p className="font-medium">এখনো কোনো ক্যাটাগরি নেই</p>
              <p className="mt-1 text-base text-muted-foreground">বাজার, যাতায়াত, ক্লায়েন্ট পেমেন্টের মতো কিছু দিয়ে শুরু করো, পরে নিজের মতো বদলে নিও।</p>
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
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-base font-medium text-primary-foreground"
                >
                  <ListPlus size={15} /> শুরুর ক্যাটাগরি যোগ করো
                </button>
                <button type="button" onClick={() => setManaging(true)} className="rounded-lg border border-border px-4 py-2 text-base">
                  নিজে বানাও
                </button>
              </div>
            </div>
          ) : (
            <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,1fr)_19rem]">
              {view === 'month' ? (
                <MonthCalendar month={book.month} days={s.days} selected={date} today={today} onPick={openDay} />
              ) : (
              /* Left: the day. A box per kind side by side; each scrolls on its own when long. */
              <div className="flex min-h-0 flex-col gap-3">
                <div className="grid min-h-0 flex-1 gap-3 md:grid-cols-3">
                  {ENTRY_KINDS.map((kind) => {
                    const info = KIND_INFO[kind];
                    const rows = live.filter((c) => c.kind === kind);
                    return (
                      <section key={kind} className={`flex min-h-0 flex-col rounded-xl border border-t-4 border-border p-3 ${info.tone}`}>
                        <div className="mb-2 flex items-baseline justify-between gap-2">
                          <h2 className={`font-semibold ${info.text}`}>{info.label}</h2>
                          <span className="truncate text-[13px] text-muted-foreground">{info.hint}</span>
                        </div>
                        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
                          {kind === 'income' &&
                            payments.map((payment) => (
                              <div key={payment.id} className="flex items-baseline justify-between gap-2 rounded-lg border border-emerald-400/30 px-2.5 py-1.5 text-sm">
                                {payment.dealId ? (
                                  <Link href={`/admin/clients/${payment.dealId}`} title="ক্লায়েন্টের জমা, বদলাতে হলে ওখানে" className="truncate hover:underline">
                                    {payment.label}
                                  </Link>
                                ) : (
                                  <span className="truncate">{payment.label}</span>
                                )}
                                <span className={`shrink-0 font-medium tabular-nums ${info.text}`}>{taka(payment.amount)}</span>
                              </div>
                            ))}
                          {rows.map((category) => (
                            <div key={category.id}>
                              <p className="mb-0.5 truncate text-sm">
                                {category.name}
                                {kind === 'debt' && book.balance[category.id] ? (
                                  <span className="ml-1 text-muted-foreground">(বাকি {taka(book.balance[category.id])})</span>
                                ) : null}
                              </p>
                              <div className={`grid gap-1.5 ${info.sides.length > 1 ? 'grid-cols-2' : ''}`}>
                                {info.sides.map((side) => amountBox(category, side.side, side.label))}
                              </div>
                            </div>
                          ))}
                          {!rows.length && (
                            <button type="button" onClick={() => setManaging(true)} className="text-base text-muted-foreground underline">
                              {kind === 'debt' ? 'কার কাছে দেনা, তার নাম যোগ করো' : `${info.label}-এর ক্যাটাগরি যোগ করো`}
                            </button>
                          )}
                        </div>
                        {(rows.length > 0 || (kind === 'income' && payments.length > 0)) && (
                          <p className="mt-2 border-t border-border pt-1.5 text-right text-sm">
                            {info.sides.map((side, index) => (
                              <span key={side.side}>
                                {index ? ' · ' : ''}
                                {side.label}: <strong>{taka(dayTotal(kind, side.side))}</strong>
                              </span>
                            ))}
                          </p>
                        )}
                      </section>
                    );
                  })}
                </div>

                <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-2.5 sm:flex-row sm:items-center">
                  <input
                    value={note}
                    onChange={(e) => {
                      setNote(e.target.value);
                      setDirty(true);
                    }}
                    maxLength={2000}
                    aria-label="দিনের নোট"
                    placeholder="দিনের নোট (ঐচ্ছিক)"
                    className={`${fieldClass} min-w-0 flex-1 py-1.5 text-base`}
                  />
                  <span className="shrink-0 text-sm text-muted-foreground">
                    খরচ <strong className={KIND_INFO.expense.text}>{taka(sum('expense', 'in'))}</strong> · আয় <strong className={KIND_INFO.income.text}>{taka(dayTotal('income', 'in'))}</strong>
                    {dirty && <span className="ml-2 text-amber-300">সেভ করা হয়নি</span>}
                  </span>
                  <button
                    type="button"
                    onClick={() => void save()}
                    disabled={saving || !dirty}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-base font-medium text-primary-foreground disabled:opacity-50"
                  >
                    <Save size={15} /> {saving ? 'সেভ হচ্ছে…' : 'সেভ করো'}
                  </button>
                </div>
              </div>
              )}

              {/* Right: the month and what is owed; each part scrolls on its own. */}
              <aside className="flex min-h-0 flex-col gap-3">
                <section className="flex min-h-0 flex-1 flex-col rounded-xl border border-border bg-card p-3">
                  <h2 className="mb-2 text-base font-semibold">{monthName(book.month)}: কোথায় কত খরচ</h2>
                  <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
                    {expenseRows.map((row) => (
                      <li key={row.name} className="space-y-0.5">
                        <div className="flex justify-between text-sm">
                          <span className="truncate">{row.name}</span>
                          <span className="tabular-nums">{taka(row.amount)}</span>
                        </div>
                        <div className="h-1 overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-rose-400" style={{ width: `${(row.amount / (expenseRows[0]?.amount || 1)) * 100}%` }} />
                        </div>
                      </li>
                    ))}
                    {!expenseRows.length && <li className="text-sm text-muted-foreground">এই মাসে এখনো খরচ লেখা হয়নি।</li>}
                  </ul>
                </section>
                <section className="rounded-xl border border-border bg-card p-3">
                  <h2 className="mb-1.5 text-base font-semibold">দেনা বাকি (এখন পর্যন্ত)</h2>
                  <ul className="max-h-28 space-y-1 overflow-y-auto pr-1 text-sm">
                    {balances.map((c) => (
                      <li key={c.id} className="flex justify-between gap-2">
                        <span className="truncate">{c.name}</span>
                        <span className="tabular-nums text-amber-300">{taka(book.balance[c.id])}</span>
                      </li>
                    ))}
                    {!balances.length && <li className="text-muted-foreground">কোনো দেনা বাকি নেই।</li>}
                  </ul>
                </section>
              </aside>
            </div>
          )}
        </>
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

type DayTotals = Book['summary']['days'][number];

/**
 * The whole month at a glance: each day shows its total spending, its income (owner, 2026-12-26:
 * client payments must show here), and what was borrowed and repaid. No per-category breakdown.
 * A click opens that day to type in. Days after today cannot be opened.
 */
function MonthCalendar({ month, days, selected, today, onPick }: { month: string; days: DayTotals[]; selected: string; today: string; onPick: (day: string) => void }) {
  const [year, mon] = month.split('-').map(Number);
  const count = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const lead = (new Date(Date.UTC(year, mon - 1, 1)).getUTCDay() + 1) % 7; // Saturday first
  const byDay = Object.fromEntries(days.map((row) => [row.day, row]));
  const cells = [...Array.from({ length: lead }, () => null), ...Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];

  return (
    <div className="flex min-h-0 flex-col rounded-xl border border-border bg-card p-1 sm:p-3">
      <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[13px] text-muted-foreground">
        {WEEKDAYS.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      {/* A row is never shorter than its fullest day, so no line is cut off; a tall month scrolls. */}
      <div className="grid min-h-0 flex-1 auto-rows-[minmax(min-content,1fr)] grid-cols-7 gap-0.5 overflow-y-auto sm:gap-1">
        {cells.map((day, index) => {
          if (!day) return <span key={`blank-${index}`} />;
          const row = byDay[day];
          const future = day > today;
          return (
            <button
              key={day}
              type="button"
              disabled={future}
              onClick={() => onPick(day)}
              aria-label={`${shortDay(day)}${row?.expense ? `, খরচ ${taka(row.expense)}` : ''}${row?.income ? `, আয় ${taka(row.income)}` : ''}${row?.borrowed ? `, ধার ${taka(row.borrowed)}` : ''}${row?.repaid ? `, শোধ ${taka(row.repaid)}` : ''}`}
              className={`flex min-h-20 min-w-0 flex-col items-stretch gap-0.5 rounded-lg border px-0.5 py-1 text-left text-sm font-medium leading-tight tabular-nums transition-colors hover:border-primary hover:bg-muted disabled:pointer-events-none disabled:opacity-35 sm:p-1.5 sm:text-base ${
                day === today ? 'border-primary' : 'border-border'
              } ${day === selected ? 'bg-muted' : ''}`}
            >
              <span className={`text-base font-bold leading-tight sm:text-lg sm:leading-tight ${day === today ? 'text-primary' : ''}`}>{bnNumber(Number(day.slice(8)))}</span>
              {row?.expense ? <Amount label="খরচ" value={row.expense} tone={KIND_INFO.expense.text} /> : null}
              {row?.income ? <Amount label="আয়" value={row.income} tone={KIND_INFO.income.text} /> : null}
              {row?.borrowed ? <Amount label="ধার" value={row.borrowed} tone={KIND_INFO.debt.text} /> : null}
              {row?.repaid ? <Amount label="শোধ" value={row.repaid} tone={REPAID_TEXT} /> : null}
            </button>
          );
        })}
      </div>
      <p className="pt-2 text-[13px] text-muted-foreground">
        প্রতি দিনে মোট কত <span className={KIND_INFO.expense.text}>খরচ</span> আর <span className={KIND_INFO.income.text}>আয়</span> হলো, কত <span className={KIND_INFO.debt.text}>ধার</span> নিলে আর কত <span className={REPAID_TEXT}>শোধ</span> দিলে · কোনো দিনে ক্লিক করলে সেই দিনের হিসাব খুলবে
      </p>
    </div>
  );
}

/**
 * One line in a calendar day: the word small, the amount big. A phone's day is too narrow for both,
 * so there the colour alone says which it is (owner, 2026-12-26); the line under the calendar is the key.
 */
function Amount({ label, value, tone }: { label: string; value: number; tone: string }) {
  const text = taka(value);
  return (
    <span className={`flex min-w-0 items-baseline gap-1 ${tone}`}>
      <span className="hidden shrink-0 text-[10px] font-normal opacity-80 sm:inline">{label}</span>
      <span className={`truncate font-bold leading-tight tracking-tight sm:hidden ${text.length > 8 ? 'text-[8px]' : text.length > 7 ? 'text-[9px]' : 'text-[11px]'}`}>{text.slice(1)}</span>
      <span className="hidden truncate text-xs font-bold leading-tight sm:inline md:text-sm md:leading-tight xl:text-base xl:leading-tight">{text}</span>
    </span>
  );
}
