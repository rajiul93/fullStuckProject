import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { currentClient } from '@/lib/server/client-auth';
import { listClientDeals } from '@/lib/server/portal';
import { money } from '@/lib/deals';
import { CLIENT_STATUS_LABEL } from '@/lib/portal';

export const dynamic = 'force-dynamic';

/** The signed-in client's own proposals. */
export default async function ClientHome() {
  const client = (await currentClient())!;
  const deals = await listClientDeals(client.id);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Hi {client.name}</h1>
        <p className="text-sm text-muted-foreground">Your proposals and projects with us.</p>
      </div>
      {deals.length === 0 ? (
        <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Nothing here yet. We will email you when your proposal is ready.</p>
      ) : (
        <ul className="space-y-3">
          {deals.map((deal) => (
            <li key={deal.id}>
              <Link
                href={`/client/proposals/${deal.id}`}
                className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 transition hover:border-primary/60"
              >
                <div className="min-w-0">
                  <p className="font-semibold break-words">{deal.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {CLIENT_STATUS_LABEL[deal.status]}
                    {deal.proposal?.price != null && ` · ${money(deal.proposal.price, deal.proposal.currency)}`}
                    {deal.proposal?.deadline && ` · Deadline ${new Date(`${deal.proposal.deadline}T00:00:00`).toLocaleDateString('en-GB', { dateStyle: 'medium' })}`}
                  </p>
                </div>
                <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
