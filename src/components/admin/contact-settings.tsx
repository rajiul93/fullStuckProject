'use client';
import { FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { adminApi } from './api';

type Settings = {
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  toEmail: string;
  hasPassword?: boolean;
};
// Hostinger defaults: SSL on port 465.
const empty: Settings = {
  host: 'smtp.hostinger.com',
  port: 465,
  secure: true,
  username: '',
  password: '',
  fromName: 'Portfolio contact form',
  toEmail: '',
};
const inputClass = 'w-full rounded-lg border border-input bg-background p-3';

/** `embedded`: inside the Settings dialog, which has its own title (no heading or card here). */
export default function ContactSettings({ embedded = false, onSaved }: { embedded?: boolean; onSaved?: () => void } = {}) {
  const [settings, setSettings] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    adminApi<{ settings: Omit<Settings, 'password'> | null }>(
      '/api/admin/contact-settings',
    )
      .then(({ settings }) => setSettings({ ...empty, ...settings }))
      .catch((error) => setLoadError(error.message))
      .finally(() => setLoading(false));
  }, []);
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    setSettings((current) => ({ ...current, [key]: value }));

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await adminApi('/api/admin/contact-settings', {
        method: 'PUT',
        body: JSON.stringify({ ...settings, hasPassword: undefined }),
      });
      setSettings((current) => ({
        ...current,
        password: '',
        hasPassword: true,
      }));
      toast.success('SMTP login works. Contact settings saved.');
      onSaved?.();
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <p role="status">Loading contact settings…</p>;
  return (
    <div className={embedded ? '' : 'max-w-2xl'}>
      {!embedded && <h2 className="text-2xl font-bold">Mail server settings</h2>}
      <p className={embedded ? 'text-sm text-muted-foreground' : 'mt-3 text-muted-foreground'}>
        Messages from the website contact form, and your replies from Contact
        mail, are sent from your own mailbox over SMTP. Contact mail reads
        the same mailbox over IMAP with this login ({settings.host.startsWith('smtp.') ? `imap.${settings.host.slice(5)}` : settings.host},
        port 993). Saving checks the login first. The password is stored
        encrypted and never shown again.
      </p>
      {loadError && (
        <p role="alert" className="mt-4 text-sm text-red-400">
          Could not load saved settings: {loadError}
        </p>
      )}
      <form
        onSubmit={save}
        className={embedded ? 'mt-6 space-y-6' : 'mt-8 space-y-6 rounded-xl border border-border bg-card p-6'}
      >
        <div className="grid gap-6 sm:grid-cols-[1fr_8rem]">
          <label className="block space-y-2">
            <span className="text-sm font-medium">SMTP host</span>
            <input
              value={settings.host}
              onChange={(e) => set('host', e.target.value)}
              required
              autoComplete="off"
              spellCheck={false}
              placeholder="smtp.hostinger.com"
              className={inputClass}
            />
          </label>
          <label className="block space-y-2">
            <span className="text-sm font-medium">Port</span>
            <input
              type="number"
              min={1}
              max={65535}
              value={settings.port}
              onChange={(e) => {
                const port = Number(e.target.value);
                setSettings((current) => ({
                  ...current,
                  port,
                  // 465 = SSL, 587 = STARTTLS
                  secure: port === 465 ? true : port === 587 ? false : current.secure,
                }));
              }}
              required
              className={inputClass}
            />
          </label>
        </div>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={settings.secure}
            onChange={(e) => set('secure', e.target.checked)}
            className="size-4"
          />
          Use SSL (on for port 465, off for 587)
        </label>
        <label className="block space-y-2">
          <span className="text-sm font-medium">Email (SMTP username)</span>
          <input
            type="email"
            value={settings.username}
            onChange={(e) => set('username', e.target.value)}
            required
            autoComplete="off"
            spellCheck={false}
            placeholder="hello@yourdomain.com"
            className={inputClass}
          />
        </label>
        <label className="block space-y-2">
          <span className="text-sm font-medium">Mailbox password</span>
          <input
            type="password"
            value={settings.password}
            onChange={(e) => set('password', e.target.value)}
            required={!settings.hasPassword}
            autoComplete="new-password"
            placeholder={
              settings.hasPassword
                ? 'Saved — leave blank to keep it'
                : 'Your mailbox password'
            }
            className={inputClass}
          />
        </label>
        <label className="block space-y-2">
          <span className="text-sm font-medium">Sender name</span>
          <input
            value={settings.fromName}
            onChange={(e) => set('fromName', e.target.value)}
            required
            maxLength={80}
            className={inputClass}
          />
        </label>
        <label className="block space-y-2">
          <span className="text-sm font-medium">Send messages to</span>
          <input
            type="email"
            value={settings.toEmail}
            onChange={(e) => set('toEmail', e.target.value)}
            required
            spellCheck={false}
            placeholder="Where you want to receive contact messages"
            className={inputClass}
          />
        </label>
        <button
          disabled={busy}
          className="rounded-lg bg-primary text-primary-foreground px-5 py-3 font-medium disabled:opacity-50"
        >
          {busy ? 'Checking login & saving…' : 'Save contact settings'}
        </button>
      </form>
    </div>
  );
}
