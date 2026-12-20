import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { deleteDeal, getDeal, updateDeal } from '@/lib/server/deals';

export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    await requireAdmin();
    return NextResponse.json({ deal: await getDeal((await params).id) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return apiError(error);
  }
}

/** The client's details and the work's name, budget and summary. */
export async function PUT(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    const invite = await updateDeal((await params).id, await request.json());
    return NextResponse.json({ success: true, invite });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    await deleteDeal((await params).id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
