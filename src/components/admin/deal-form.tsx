'use client';
import { FormEvent, useState } from 'react';
import { SOURCES, type DealInput } from '@/lib/deals';

export const fieldClass = 'w-full rounded-lg border border-input bg-background p-2.5 text-sm';

export type DealFields = {
  title: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  company: string;
  source: string;
  budget: string;
  summary: string;
};

export const emptyDeal: DealFields = {
  title: '',
  clientName: '',
  clientEmail: '',
  clientPhone: '',
  company: '',
  source: '',
  budget: '',
  summary: '',
};

/** The client's details and the work in one form: for a new lead and for editing one. */
export function DealForm({
  initial,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initial: DealFields;
  submitLabel: string;
  busy: boolean;
  onSubmit: (fields: DealInput) => void;
  onCancel?: () => void;
}) {
  const [fields, setFields] = useState(initial);
  const set = (key: keyof DealFields) => (event: { target: { value: string } }) =>
    setFields((current) => ({ ...current, [key]: event.target.value }));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit(fields);
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">কাজের নাম *</span>
        <input value={fields.title} onChange={set('title')} required maxLength={160} placeholder="যেমন: রেস্টুরেন্টের ওয়েবসাইট" className={fieldClass} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">ক্লায়েন্টের নাম *</span>
          <input value={fields.clientName} onChange={set('clientName')} required maxLength={120} className={fieldClass} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">কোম্পানি</span>
          <input value={fields.company} onChange={set('company')} maxLength={120} className={fieldClass} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">ইমেইল</span>
          <input type="email" value={fields.clientEmail} onChange={set('clientEmail')} maxLength={254} spellCheck={false} className={fieldClass} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">ফোন / WhatsApp</span>
          <input type="tel" value={fields.clientPhone} onChange={set('clientPhone')} maxLength={40} className={fieldClass} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">কোথা থেকে এসেছে</span>
          <select value={fields.source} onChange={set('source')} className={fieldClass}>
            <option value="">—</option>
            {SOURCES.map((source) => (
              <option key={source}>{source}</option>
            ))}
          </select>
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm font-medium">আনুমানিক বাজেট</span>
          <input value={fields.budget} onChange={set('budget')} maxLength={60} placeholder="যেমন: ৳20k–30k বা $500" className={fieldClass} />
        </label>
      </div>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">ছোট নোট</span>
        <textarea value={fields.summary} onChange={set('summary')} rows={3} maxLength={4000} placeholder="কী চায়, কী নিয়ে কথা হলো…" className={fieldClass} />
      </label>
      <div className="flex justify-end gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-lg border border-border px-4 py-2 text-sm">
            বাতিল
          </button>
        )}
        <button disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
          {busy ? 'সেভ হচ্ছে…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
