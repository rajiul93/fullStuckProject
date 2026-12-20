import { redirect } from 'next/navigation';
import { currentClient } from '@/lib/server/client-auth';
import ClientHeader from '@/components/client/client-header';

export const dynamic = 'force-dynamic';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const client = await currentClient();
  if (!client) redirect('/client/login');
  return (
    // The same green glow as the sign-in page, behind the whole dashboard.
    <div className="client-welcome client-dashboard relative min-h-screen">
      <div className="relative">
        <ClientHeader />
        <main className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6">{children}</main>
      </div>
    </div>
  );
}
