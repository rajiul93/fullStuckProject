import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { setDealStatus } from '@/lib/server/deals';

type Context = { params: Promise<{ id: string }> };

/**
 * Moves the deal to another step (cancelled needs a reason); the timeline records it. `invite` says
 * whether the client portal email went out (first move to the proposal step only).
 */
export async function PUT(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    const invite = await setDealStatus((await params).id, await request.json());
    return NextResponse.json({ success: true, invite });
  } catch (error) {
    return apiError(error);
  }
}
