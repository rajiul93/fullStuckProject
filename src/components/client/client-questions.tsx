'use client';
import { FormEvent, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { MessageCircleQuestion } from 'lucide-react';
import type { getClientDeal } from '@/lib/server/portal';
import { clientApi } from './api';

// Quill touches `document`, so it loads in the browser only.
const RichText = dynamic(() => import('@/components/rich-text'), {
  ssr: false,
  loading: () => <p className="text-sm text-muted-foreground">Loading…</p>,
});

type Inquiry = Awaited<ReturnType<typeof getClientDeal>>['inquiries'][number];

/** The owner's questions. The client fills in any of them and saves once; answers can be changed later. */
export default function ClientQuestions({ dealId, inquiries }: { dealId: string; inquiries: Inquiry[] }) {
  const router = useRouter();
  // Only what they typed since the last save.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  if (!inquiries.length) return null;

  const open = inquiries.filter((item) => !item.answer).length;
  const answers = inquiries.flatMap(({ id, answer }) => {
    const text = drafts[id];
    return text && text !== answer ? [{ id, answer: text }] : [];
  });

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await clientApi(`/api/client/deals/${dealId}/inquiries`, { method: 'PUT', body: JSON.stringify({ answers }) });
      toast.success('Thank you. Your answers are saved.');
      setDrafts({});
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className={`space-y-5 rounded-xl border bg-card p-4 md:p-6 ${open ? 'border-primary/50' : 'border-border'}`}>
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <MessageCircleQuestion size={18} /> Questions for you
        </h2>
        <p className="text-sm text-muted-foreground">
          {open ? `${open} waiting for your answer. You can answer some now and the rest later.` : 'All answered, thank you. You can still change an answer.'}
        </p>
      </div>
      <ol className="space-y-5">
        {inquiries.map((item, index) => (
          <li key={item.id}>
            <div className="mb-2 flex gap-2 text-sm font-medium">
              <span>{index + 1}.</span>
              <div className="min-w-0 flex-1">
                <RichText initialContent={item.question} readOnly />
              </div>
            </div>
            <RichText
              initialContent={item.answer ?? ''}
              onChange={(text) => setDrafts((current) => ({ ...current, [item.id]: text }))}
              label={`Answer to question ${index + 1}`}
              placeholder="Your answer"
            />
          </li>
        ))}
      </ol>
      <button disabled={saving || !answers.length} className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50">
        {saving ? 'Saving…' : 'Save answers'}
      </button>
    </form>
  );
}
