import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { currentClient } from '@/lib/server/client-auth';
import { listClientDeals } from '@/lib/server/portal';
import { money } from '@/lib/deals';
import { CLIENT_STATUS_LABEL } from '@/lib/portal';
import ReviewButton from '@/components/client/review-button';

export const dynamic = 'force-dynamic';

/** The signed-in client's own proposals. */
export default async function ClientHome() {
  const client = (await currentClient())!;
  const deals = await listClientDeals(client.id);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Our work</h1>
        <p className="text-sm text-muted-foreground">Your proposals and projects with us.</p>
      </div>
      {deals.length === 0 ? (
        <p className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">Nothing here yet. We will email you when your proposal is ready.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {deals.map((deal) => (
            <li key={deal.id} className="flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-4 transition hover:border-primary/60">
              <div className="flex items-start justify-between gap-2">
                <span className="inline-block rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-medium text-primary">{CLIENT_STATUS_LABEL[deal.status]}</span>
                <ReviewButton dealId={deal.id} title={deal.title} review={deal.review} />
              </div>
              <Link href={`/client/proposals/${deal.id}`} className="group flex flex-1 flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="line-clamp-2 font-semibold break-words group-hover:underline">{deal.title}</p>
                  {deal.openQuestions > 0 && (
                    <p className="text-xs font-medium text-amber-400">
                      {deal.openQuestions} {deal.openQuestions === 1 ? 'question needs' : 'questions need'} your answer
                    </p>
                  )}
                </div>
                <div className="space-y-1 text-sm">
                  <p className="text-lg font-semibold">{deal.proposal?.price != null ? money(deal.proposal.price, deal.proposal.currency) : '—'}</p>
                  <p className="text-muted-foreground">
                    {deal.proposal?.deadline
                      ? `Deadline ${new Date(`${deal.proposal.deadline}T00:00:00`).toLocaleDateString('en-GB', { dateStyle: 'medium' })}`
                      : 'No deadline yet'}
                  </p>
                  <p className="inline-flex items-center gap-1 pt-1 text-xs text-muted-foreground group-hover:text-foreground">
                    Open <ChevronRight size={14} />
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
