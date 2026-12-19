'use client';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ChevronRight, Cloud, Mail } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { adminApi } from './api';
import ContactSettings from './contact-settings';
import StorageSettings from './storage-settings';

type Status = { connected: boolean; detail: string } | null;
type Which = 'email' | 'storage';

const ROWS: Record<Which, { title: string; description: string; Icon: typeof Mail; tint: string; form: (onSaved: () => void) => ReactNode }> = {
  email: {
    title: 'Email',
    description: 'Contact form-এর মেইল পাঠানো, আর Contact mail-এ মেইল পড়া ও উত্তর দেওয়া। আপনার মেইলবক্সের SMTP আর IMAP।',
    Icon: Mail,
    tint: 'from-sky-400/25 to-sky-400/5 text-sky-300',
    form: (onSaved) => <ContactSettings embedded onSaved={onSaved} />,
  },
  storage: {
    title: 'Cloud storage',
    description: 'Project আর proposal-এর ছবি রাখার জায়গা। Cloudflare R2।',
    Icon: Cloud,
    tint: 'from-amber-400/25 to-amber-400/5 text-amber-300',
    form: (onSaved) => <StorageSettings embedded onSaved={onSaved} />,
  },
};

function StatusBadge({ status }: { status: Status }) {
  if (!status) return <span className="text-xs text-muted-foreground">দেখছি…</span>;
  return status.connected ? (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-emerald-300">
      <span className="size-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px] shadow-emerald-400" />
      <span className="truncate">যুক্ত · {status.detail}</span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs text-amber-300">
      <span className="size-1.5 rounded-full bg-amber-400" /> এখনো সেট করা হয়নি
    </span>
  );
}

/** Settings: one row per service with its state; "Setup" opens its form in a dialog. */
export default function SettingsPanel() {
  const [status, setStatus] = useState<Record<Which, Status>>({ email: null, storage: null });
  const [open, setOpen] = useState<Which | null>(null);

  const load = useCallback(() => {
    adminApi<{ settings: { username: string; host: string } | null }>('/api/admin/contact-settings')
      .then(({ settings }) => setStatus((s) => ({ ...s, email: settings ? { connected: true, detail: `${settings.username} · ${settings.host}` } : { connected: false, detail: '' } })))
      .catch(() => setStatus((s) => ({ ...s, email: { connected: false, detail: '' } })));
    adminApi<{ settings: { bucket: string; publicUrl: string } | null }>('/api/admin/settings')
      .then(({ settings }) => setStatus((s) => ({ ...s, storage: settings ? { connected: true, detail: `${settings.bucket} · ${settings.publicUrl.replace(/^https?:\/\//, '')}` } : { connected: false, detail: '' } })))
      .catch(() => setStatus((s) => ({ ...s, storage: { connected: false, detail: '' } })));
  }, []);
  useEffect(load, [load]);

  const row = open ? ROWS[open] : null;
  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">আপনার মেইলবক্স আর ছবির storage এখানে যুক্ত করুন।</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_0_hsl(var(--border))]">
        {(Object.keys(ROWS) as Which[]).map((key, index) => {
          const { title, description, Icon, tint } = ROWS[key];
          const connected = status[key]?.connected;
          return (
            <div key={key} className={`flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-5 md:p-6 ${index ? 'border-t border-border' : ''}`}>
              <span className={`flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ring-1 ring-white/10 ${tint}`}>
                <Icon size={22} />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <h2 className="font-semibold">{title}</h2>
                <p className="text-sm text-muted-foreground">{description}</p>
                <StatusBadge status={status[key]} />
              </div>
              <button
                type="button"
                onClick={() => setOpen(key)}
                className={`inline-flex shrink-0 items-center justify-center gap-1 self-start rounded-lg px-4 py-2 text-sm font-medium transition sm:self-center ${
                  connected ? 'border border-border hover:bg-muted' : 'bg-primary text-primary-foreground hover:opacity-90'
                }`}
              >
                {connected ? 'বদলাও' : 'Setup'} <ChevronRight size={15} />
              </button>
            </div>
          );
        })}
      </div>

      <Dialog
        open={open !== null}
        onOpenChange={(value) => {
          if (!value) {
            setOpen(null);
            load();
          }
        }}
      >
        <DialogContent className="admin-root dark max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {row && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <row.Icon size={18} /> {row.title}
                </DialogTitle>
                <DialogDescription className="sr-only">{row.description}</DialogDescription>
              </DialogHeader>
              {row.form(load)}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
