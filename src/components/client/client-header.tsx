'use client';
import { FormEvent, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { KeyRound, LogOut } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { site } from '@/lib/site';
import { clientApi } from './api';

const field = 'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm';

export default function ClientHeader({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [changing, setChanging] = useState(false);
  const [busy, setBusy] = useState(false);

  async function signOut() {
    await clientApi('/api/client/logout', { method: 'POST' }).catch(() => undefined);
    router.replace('/client/login');
    router.refresh();
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (form.get('next') !== form.get('repeat')) return toast.error('The new passwords do not match.');
    setBusy(true);
    try {
      await clientApi('/api/client/password', { method: 'PUT', body: JSON.stringify({ current: form.get('current'), next: form.get('next') }) });
      toast.success('Password changed');
      setChanging(false);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <header className="border-b border-border bg-card/60">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
        <Link href="/client" aria-label={`${site.name} — your dashboard`} className="block">
          <Image src="/images/logo-rayhan-signature.png" alt="" width={785} height={200} className="h-9 w-auto" priority />
        </Link>
        <div className="flex items-center gap-3 text-sm">
          <span className="hidden text-muted-foreground sm:inline" title={email}>
            {name}
          </span>
          <button type="button" onClick={() => setChanging(true)} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
            <KeyRound size={14} /> Password
          </button>
          <button type="button" onClick={signOut} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </div>
      <Dialog open={changing} onOpenChange={setChanging}>
        <DialogContent className="admin-root dark sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change password</DialogTitle>
            <DialogDescription>At least 8 characters.</DialogDescription>
          </DialogHeader>
          <form onSubmit={changePassword} className="space-y-3">
            <input type="password" name="current" required autoComplete="current-password" placeholder="Current password" className={field} />
            <input type="password" name="next" required minLength={8} autoComplete="new-password" placeholder="New password" className={field} />
            <input type="password" name="repeat" required minLength={8} autoComplete="new-password" placeholder="New password again" className={field} />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setChanging(false)} className="rounded-lg border border-border px-4 py-2 text-sm">
                Cancel
              </button>
              <button disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
                {busy ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </header>
  );
}
