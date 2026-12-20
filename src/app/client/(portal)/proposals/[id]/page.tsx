import { notFound } from 'next/navigation';
import { currentClient } from '@/lib/server/client-auth';
import { getClientDeal } from '@/lib/server/portal';
import { HttpError } from '@/lib/server/http';
import ClientProposal from '@/components/client/client-proposal';

export const dynamic = 'force-dynamic';

/** One of the client's own proposals; another client's id is a plain 404. */
export default async function ClientProposalPage({ params }: { params: Promise<{ id: string }> }) {
  const client = (await currentClient())!;
  const { id } = await params;
  const deal = await getClientDeal(client.id, id).catch((error: unknown) => {
    if (error instanceof HttpError && error.status === 404) return null;
    throw error;
  });
  if (!deal) notFound();
  return <ClientProposal deal={deal} />;
}
