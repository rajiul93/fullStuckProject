'use client';
import { FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { adminApi } from './api';

type Settings = { serviceId: string; templateId: string; publicKey: string };
const empty: Settings = { serviceId: '', templateId: '', publicKey: '' };
const fields = [
  ['serviceId', 'Service ID', 'service_xxxxxxx'],
  ['templateId', 'Template ID', 'template_xxxxxxx'],
  ['publicKey', 'Public key', 'Account → General → Public Key'],
] as const;

export default function ContactSettings() {
  const [settings, setSettings] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    adminApi<{ settings: Settings | null }>('/api/admin/contact-settings')
      .then(({ settings }) => setSettings({ ...empty, ...settings }))
      .catch((error) => setLoadError(error.message))
      .finally(() => setLoading(false));
  }, []);
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await adminApi('/api/admin/contact-settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      toast.success('Contact form settings saved.');
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <p role="status">Loading contact settings…</p>;
  return (
    <div className="max-w-2xl">
      <h1 className="text-3xl font-bold">Contact email (EmailJS)</h1>
      <p className="mt-3 text-muted-foreground">
        Messages from the website contact form are sent through EmailJS. The
        template must use the variables {'{{name}}'}, {'{{email}}'} and{' '}
        {'{{message}}'}.
      </p>
      {loadError && (
        <p role="alert" className="mt-4 text-sm text-red-400">
          Could not load saved settings: {loadError}
        </p>
      )}
      <form
        onSubmit={save}
        className="mt-8 space-y-6 rounded-xl border border-border bg-card p-6"
      >
        {fields.map(([key, label, placeholder]) => (
          <label key={key} className="block space-y-2">
            <span className="text-sm font-medium">{label}</span>
            <input
              value={settings[key]}
              onChange={(event) =>
                setSettings({ ...settings, [key]: event.target.value })
              }
              required
              autoComplete="off"
              spellCheck={false}
              placeholder={placeholder}
              className="w-full rounded-lg border border-input bg-background p-3"
            />
          </label>
        ))}
        <button
          disabled={busy}
          className="rounded-lg bg-primary text-primary-foreground px-5 py-3 font-medium disabled:opacity-50"
        >
          {busy ? 'Saving…' : 'Save contact settings'}
        </button>
      </form>
    </div>
  );
}
