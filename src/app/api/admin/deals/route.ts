import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { createDeal, listDeals } from '@/lib/server/deals';

export const dynamic = 'force-dynamic';

/** Every deal for the board, with the summary at the top. */
export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json(await listDeals(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return apiError(error);
  }
}

/** A new lead. */
export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    return NextResponse.json({ deal: await createDeal(await request.json()) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
