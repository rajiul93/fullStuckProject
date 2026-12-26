'use client';
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { money, type Currency } from '@/lib/deals';
import { taka, todayInDhaka } from '@/lib/finance';
import { adminApi } from './api';
import { fieldClass } from './deal-form';

export type Payment = { id: string; date: string; amount: number; currency: Currency; amountBdt: number };

const shortDate = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { dateStyle: 'medium' });

/**
 * জমা: what the client has paid so far. Each payment is saved at once (apart from the proposal) and
 * counts as income in the money book on its date. It sits inside the proposal's form, so its
 * button is type="button" and Enter is caught here instead of saving the proposal.
 */
export default function DealPayments({
  dealId,
  payments,
  price,
  currency,
  busy,
  run,
}: {
  dealId: string;
  payments: Payment[];
  price: number | null;
  currency: Currency;
  busy: boolean;
  run: (action: () => Promise<unknown>, done: string) => Promise<boolean>;
}) {
  const [amount, setAmount] = useState('');
  const [bdt, setBdt] = useState('');
  const [date, setDate] = useState(todayInDhaka);
  const foreign = currency !== 'BDT';
  const ready = Number(amount) > 0 && (!foreign || Number(bdt) > 0) && !!date && !busy;

  const paid = payments.filter((payment) => payment.currency === currency).reduce((sum, payment) => sum + payment.amount, 0);
  // Payments in another currency cannot be taken off this price, so what is left is then unknown.
  const mixed = payments.some((payment) => payment.currency !== currency);
  const left = price === null || mixed ? null : Math.round((price - paid) * 100) / 100;

  async function add() {
    if (!ready) return;
    const body = JSON.stringify({ amount: Number(amount), currency, amountBdt: foreign ? Number(bdt) : Number(amount), date });
    if (await run(() => adminApi(`/api/admin/deals/${dealId}/payments`, { method: 'POST', body }), 'জমা হলো, আয়েও যোগ হলো')) {
      setAmount('');
      setBdt('');
    }
  }

  return (
    <div
      role="group"
      aria-label="জমা"
      onKeyDown={(e) => {
        if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement)) return;
        e.preventDefault();
        void add();
      }}
      className="space-y-3 rounded-lg border border-emerald-400/30 bg-emerald-400/[0.04] p-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-sm font-medium">জমা</h3>
        <p className="text-sm text-muted-foreground">
          মোট জমা <strong className="text-emerald-300">{money(paid, currency)}</strong>
          {left !== null && (
            <>
              {' · '}
              {left >= 0 ? 'বাকি' : 'বেশি জমা'} <strong className="text-foreground">{money(Math.abs(left), currency)}</strong>
            </>
          )}
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="block w-36 space-y-1">
          <span className="text-xs text-muted-foreground">কত দিল ({currency})</span>
          <input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" className={fieldClass} />
        </label>
        {foreign && (
          <label className="block w-36 space-y-1">
            <span className="text-xs text-muted-foreground">টাকায় কত পেলে (৳)</span>
            <input type="number" min={0} step="0.01" value={bdt} onChange={(e) => setBdt(e.target.value)} placeholder="0" className={fieldClass} />
          </label>
        )}
        <label className="block w-40 space-y-1">
          <span className="text-xs text-muted-foreground">কবে</span>
          <input type="date" max={todayInDhaka()} value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} />
        </label>
        <button type="button" disabled={!ready} onClick={() => void add()} className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-black disabled:opacity-50">
          জমা করো
        </button>
      </div>
      {payments.length > 0 && (
        <ul className="divide-y divide-border text-sm">
          {payments.map((payment) => (
            <li key={payment.id} className="flex items-center gap-3 py-1.5">
              <span className="text-muted-foreground">{shortDate(payment.date)}</span>
              <span className="ml-auto font-medium tabular-nums">
                {money(payment.amount, payment.currency)}
                {payment.currency !== 'BDT' && <span className="ml-1 font-normal text-muted-foreground">({taka(payment.amountBdt)})</span>}
              </span>
              <button
                type="button"
                aria-label={`${shortDate(payment.date)}-এর জমা মুছো`}
                disabled={busy}
                onClick={() =>
                  confirm('এই জমাটা মুছবে? হিসাবের আয় থেকেও বাদ যাবে।') &&
                  void run(() => adminApi(`/api/admin/deals/${dealId}/payments/${payment.id}`, { method: 'DELETE' }), 'জমা মুছলো')
                }
                className="text-muted-foreground hover:text-rose-400 disabled:opacity-50"
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">এখানে জমা করলে হিসাবের আয় আর ক্যালেন্ডারে নিজে থেকেই যোগ হয়, সেখানে আবার লিখতে হবে না।</p>
    </div>
  );
}
