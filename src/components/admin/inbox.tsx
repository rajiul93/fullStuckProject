'use client';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowLeft, CornerUpLeft, ImageIcon, Paperclip, RefreshCw } from 'lucide-react';
import { adminApi } from './api';
import type { Address, InboxItem, InboxMessage } from '@/lib/server/mailbox';

type InboxPage = {
  messages: InboxItem[];
  total: number;
  unread: number;
  page: number;
  pages: number;
  mailbox: string;
};

const who = (address: Address | null) => address?.name || address?.address || 'Unknown sender';
const when = (iso: string | null, long = false) =>
  iso
    ? new Date(iso).toLocaleString(undefined, long
        ? { dateStyle: 'medium', timeStyle: 'short' }
        : new Date(iso).toDateString() === new Date().toDateString()
          ? { timeStyle: 'short' }
          : { day: 'numeric', month: 'short' })
    : '';
const kb = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

/**
 * An email's own HTML, shown in a sandboxed iframe: no scripts, no access to this page, links open
 * in a new tab, and remote images (tracking pixels) blocked until "Show images".
 */
function EmailHtml({ html, images }: { html: string; images: boolean }) {
  const csp = `default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data: cid:${images ? ' https: http:' : ''}`;
  const doc = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><base target="_blank"><style>body{margin:0;padding:16px;font:14px/1.6 system-ui,sans-serif;color:#111;background:#fff;word-wrap:break-word}img{max-width:100%;height:auto}</style></head><body>${html}</body></html>`;
  return (
    <iframe
      title="Email content"
      sandbox="allow-popups allow-popups-to-escape-sandbox"
      srcDoc={doc}
      className="h-[28rem] w-full rounded-lg border border-border bg-white"
    />
  );
}

function Reader({ uid, onBack, onReplied }: { uid: number; onBack: () => void; onReplied: (uid: number) => void }) {
  const [message, setMessage] = useState<InboxMessage | null>(null);
  const [error, setError] = useState('');
  const [images, setImages] = useState(false);
  const [showHtml, setShowHtml] = useState(true);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);

  // A new Reader is mounted for each email (key), so this only fetches.
  useEffect(() => {
    adminApi<{ message: InboxMessage }>(`/api/admin/inbox/${uid}`)
      .then(({ message }) => setMessage(message))
      .catch((e: Error) => setError(e.message));
  }, [uid]);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!reply.trim()) return;
    setSending(true);
    try {
      const { to } = await adminApi<{ to: string }>(`/api/admin/inbox/${uid}/reply`, {
        method: 'POST',
        body: JSON.stringify({ text: reply }),
      });
      toast.success(`Reply sent to ${to}`);
      setReply('');
      setMessage((current) => (current ? { ...current, answered: true } : current));
      onReplied(uid);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground lg:hidden">
        <ArrowLeft size={16} /> Back to inbox
      </button>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      {!message && !error && <p role="status" className="text-sm text-muted-foreground">Opening email…</p>}
      {message && (
        <>
          <div className="space-y-1">
            <h2 className="text-xl font-semibold break-words">{message.subject}</h2>
            <p className="text-sm">
              <strong>{who(message.from)}</strong>{' '}
              {message.from && <span className="text-muted-foreground">&lt;{message.from.address}&gt;</span>}
            </p>
            <p className="text-xs text-muted-foreground">
              {when(message.date, true)}
              {message.to.length > 0 && <> · to {message.to.map((a) => a.address).join(', ')}</>}
              {message.replyTo && message.replyTo.address !== message.from?.address && <> · reply goes to {message.replyTo.address}</>}
              {message.answered && <> · <span className="text-emerald-400">Replied</span></>}
            </p>
          </div>

          {message.html && (
            <div className="flex flex-wrap gap-3 text-xs">
              <button type="button" onClick={() => setShowHtml((v) => !v)} className="underline text-muted-foreground hover:text-foreground">
                {showHtml ? 'Show plain text' : 'Show formatted'}
              </button>
              {showHtml && !images && (
                <button type="button" onClick={() => setImages(true)} className="inline-flex items-center gap-1 underline text-muted-foreground hover:text-foreground">
                  <ImageIcon size={13} /> Show images
                </button>
              )}
            </div>
          )}
          {message.html && showHtml ? (
            <EmailHtml html={message.html} images={images} />
          ) : (
            <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-background p-4 font-sans text-sm">
              {message.text || '(This email has no text.)'}
            </pre>
          )}

          {message.attachments.length > 0 && (
            <ul className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              {message.attachments.map((file, index) => (
                <li key={index} className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1">
                  <Paperclip size={12} /> {file.filename} · {kb(file.size)}
                </li>
              ))}
              <li className="py-1">Open attachments in your mail app.</li>
            </ul>
          )}

          <form onSubmit={send} className="space-y-3 rounded-xl border border-border bg-card p-4">
            <label className="block space-y-2">
              <span className="flex items-center gap-1.5 text-sm font-medium">
                <CornerUpLeft size={15} /> Reply to {message.replyTo?.address ?? message.from?.address}
              </span>
              <textarea
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={6}
                maxLength={20_000}
                placeholder="Write your reply… (the original email is quoted below it)"
                className="w-full rounded-lg border border-input bg-background p-3 text-sm"
              />
            </label>
            <button disabled={sending || !reply.trim()} className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-50">
              {sending ? 'Sending…' : 'Send reply'}
            </button>
          </form>
        </>
      )}
    </div>
  );
}

/** The mailbox's INBOX: read emails and reply from here. */
export default function Inbox() {
  const [data, setData] = useState<InboxPage | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<number | null>(null);

  // Loading starts where the user asks (refresh, page buttons); this only fetches.
  const fetchPage = useCallback((which: number) => {
    adminApi<InboxPage>(`/api/admin/inbox?page=${which}`)
      .then((result) => {
        setData(result);
        setError('');
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => fetchPage(page), [fetchPage, page]);
  const goTo = (which: number) => {
    setLoading(true);
    setPage(which);
  };
  const refresh = () => {
    setLoading(true);
    fetchPage(page);
  };

  const mark = (uid: number, patch: Partial<InboxItem>) =>
    setData((current) => {
      if (!current) return current;
      const wasUnread = current.messages.find((m) => m.uid === uid && !m.seen && patch.seen);
      return {
        ...current,
        unread: wasUnread ? Math.max(0, current.unread - 1) : current.unread,
        messages: current.messages.map((m) => (m.uid === uid ? { ...m, ...patch } : m)),
      };
    });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Contact mail</h1>
          <p className="text-sm text-muted-foreground">
            {data ? <>{data.mailbox} · {data.total} emails{data.unread ? `, ${data.unread} unread` : ''}</> : 'Your mailbox'}
          </p>
        </div>
        <button type="button" onClick={refresh} disabled={loading} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm disabled:opacity-50">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>
      {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className={open !== null ? 'hidden lg:block' : ''}>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {data?.messages.map((m) => (
              <li key={m.uid}>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(m.uid);
                    mark(m.uid, { seen: true });
                  }}
                  aria-current={open === m.uid ? 'true' : undefined}
                  className={`block w-full px-4 py-3 text-left hover:bg-muted/50 ${open === m.uid ? 'bg-muted' : ''}`}
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className={`truncate text-sm ${m.seen ? '' : 'font-bold'}`}>
                      {!m.seen && <span className="mr-1.5 inline-block size-2 rounded-full bg-blue-400 align-middle" aria-label="Unread" />}
                      {who(m.from)}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">{when(m.date)}</span>
                  </span>
                  <span className={`mt-0.5 block truncate text-sm ${m.seen ? 'text-muted-foreground' : ''}`}>
                    {m.answered && <CornerUpLeft size={12} className="mr-1 inline text-emerald-400" aria-label="Replied" />}
                    {m.subject}
                  </span>
                </button>
              </li>
            ))}
            {data && data.messages.length === 0 && <li className="px-4 py-10 text-center text-sm text-muted-foreground">No emails here.</li>}
            {!data && loading && <li className="px-4 py-10 text-center text-sm text-muted-foreground">Opening the mailbox…</li>}
          </ul>
          {data && data.pages > 1 && (
            <div className="mt-3 flex items-center justify-between text-sm">
              <button type="button" disabled={page <= 1 || loading} onClick={() => goTo(page - 1)} className="underline disabled:opacity-40">Newer</button>
              <span className="text-muted-foreground">Page {data.page} of {data.pages}</span>
              <button type="button" disabled={page >= data.pages || loading} onClick={() => goTo(page + 1)} className="underline disabled:opacity-40">Older</button>
            </div>
          )}
        </div>

        <div className={open === null ? 'hidden lg:block' : ''}>
          {open === null ? (
            <p className="rounded-xl border border-dashed border-border px-4 py-16 text-center text-sm text-muted-foreground">Pick an email to read it and reply.</p>
          ) : (
            <Reader key={open} uid={open} onBack={() => setOpen(null)} onReplied={(uid) => mark(uid, { answered: true })} />
          )}
        </div>
      </div>
    </section>
  );
}
