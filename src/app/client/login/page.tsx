'use client';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { clientApi } from '@/components/client/api';
import { site } from '@/lib/site';

export default function ClientLoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      await clientApi('/api/client/login', { method: 'POST', body: JSON.stringify(Object.fromEntries(form)) });
      router.replace('/client');
      router.refresh();
    } catch (error) {
      setError((error as Error).message);
      setBusy(false);
    }
  }
  return (
    <main className="client-welcome relative flex min-h-screen items-center justify-center overflow-hidden p-6">
      {/* On phones the form sits straight on the glow; the glass card starts from the sm width. */}
      <form
        onSubmit={submit}
        className="relative w-full max-w-md space-y-6 sm:rounded-2xl sm:border sm:border-white/10 sm:bg-black/25 sm:p-8 sm:shadow-2xl sm:shadow-emerald-950/40 sm:backdrop-blur-md"
      >
        <div className="text-center">
          <p className="mb-2 text-sm text-primary">{site.name.toUpperCase()}</p>
          <h1 className="text-4xl font-bold">Work together</h1>
          <p className="mt-2 text-sm text-white/70">
            See your proposal and follow our work in one place. Your email and password are in the email we sent you.
          </p>
        </div>
        <label className="block space-y-2">
          <span>Email</span>
          <input type="email" name="email" autoComplete="username" required className="w-full rounded-lg border border-white/15 bg-black/30 p-3 placeholder:text-white/40 focus:border-primary/70" />
        </label>
        <label className="block space-y-2">
          <span>Password</span>
          <input type="password" name="password" autoComplete="current-password" required className="w-full rounded-lg border border-white/15 bg-black/30 p-3 placeholder:text-white/40 focus:border-primary/70" />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}
        <button disabled={busy} className="w-full rounded-lg bg-primary p-3 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="text-center text-xs text-white/60">Forgot your password? Reply to our email and we will send you a new one.</p>
      </form>
    </main>
  );
}
