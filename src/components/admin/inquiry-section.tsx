'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Trash2 } from 'lucide-react';
import { adminApi } from './api';

// Quill touches `document`, so it loads in the browser only.
const RichText = dynamic(() => import('@/components/rich-text'), {
  ssr: false,
  loading: () => <p className="text-sm text-muted-foreground">লোড হচ্ছে…</p>,
});

export type Inquiry = { id: string; question: string; answer: string | null; answeredAt: string | null };

const dateTime = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** What the owner needs to know from the client: questions added here, answered in the portal. */
export function InquirySection({
  dealId,
  inquiries,
  clientCanSee,
  busy,
  run,
}: {
  dealId: string;
  inquiries: Inquiry[];
  /** False while the deal's step is hidden from the client. */
  clientCanSee: boolean;
  busy: boolean;
  run: (action: () => Promise<unknown>, done: string) => Promise<boolean>;
}) {
  const [question, setQuestion] = useState('');
  // A new key empties the editor after a question is added.
  const [added, setAdded] = useState(0);
  const url = `/api/admin/deals/${dealId}/inquiries`;
  // Still waiting first, so what is missing is seen at once.
  const sorted = [...inquiries.filter((item) => !item.answer), ...inquiries.filter((item) => item.answer)];

  return (
    <section className="space-y-5 rounded-xl border border-border bg-card p-4 md:p-6">
      <div>
        <h2 className="text-xl font-semibold">Inquiry</h2>
        <p className="text-sm text-muted-foreground">
          {clientCanSee
            ? 'ক্লায়েন্টের কাছে যা জানার আছে এখানে লেখো। সে তার dashboard থেকে উত্তর দেবে।'
            : 'এই ধাপে ক্লায়েন্ট কিছু দেখতে পায় না। Proposal ধাপে নিলে সে প্রশ্নগুলো দেখে উত্তর দিতে পারবে।'}
        </p>
      </div>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (await run(() => adminApi(url, { method: 'POST', body: JSON.stringify({ question }) }), 'প্রশ্ন যোগ হলো')) {
            setQuestion('');
            setAdded((n) => n + 1);
          }
        }}
        className="space-y-2"
      >
        <RichText key={added} onChange={setQuestion} label="নতুন প্রশ্ন" placeholder="নতুন প্রশ্ন লেখো…" />
        <button disabled={busy || !question} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
          যোগ করো
        </button>
      </form>
      {sorted.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">এখনো কোনো প্রশ্ন নেই।</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {sorted.map((item) => (
            <li key={item.id} className="flex items-start gap-3 p-4">
              <div className="min-w-0 flex-1 space-y-1.5">
                <RichText initialContent={item.question} readOnly />
                {item.answer ? (
                  <>
                    <div className="rounded-lg bg-muted/50 p-3">
                      {/* The client may change the answer: a new one is a new view. */}
                      <RichText key={item.answeredAt} initialContent={item.answer} readOnly />
                    </div>
                    <p className="text-xs text-emerald-400">উত্তর এসেছে {item.answeredAt && dateTime(item.answeredAt)}</p>
                  </>
                ) : (
                  <p className="text-xs text-amber-400">উত্তর বাকি</p>
                )}
              </div>
              <button
                type="button"
                disabled={busy}
                aria-label="প্রশ্ন মুছো"
                title="মুছো"
                onClick={() =>
                  confirm(item.answer ? 'প্রশ্ন আর ক্লায়েন্টের উত্তর দুটোই মুছবে?' : 'প্রশ্নটা মুছবে?') &&
                  void run(() => adminApi(`${url}/${item.id}`, { method: 'DELETE' }), 'প্রশ্ন মুছলো')
                }
                className="shrink-0 rounded-lg border border-border p-2 text-muted-foreground hover:border-rose-400 hover:text-rose-400 disabled:opacity-50"
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
