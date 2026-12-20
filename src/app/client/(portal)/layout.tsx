import { redirect } from 'next/navigation';
import { currentClient } from '@/lib/server/client-auth';
import ClientHeader from '@/components/client/client-header';

export const dynamic = 'force-dynamic';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const client = await currentClient();
  if (!client) redirect('/client/login');
  return (
    <>
      <ClientHeader name={client.name} email={client.email} />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 md:px-6">{children}</main>
    </>
  );
}
