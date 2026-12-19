import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { saveProposal } from '@/lib/server/deals';

type Context = { params: Promise<{ id: string }> };

/** Saves the proposal: price, advance, deadline, status and the Quill body. */
export async function PUT(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    return NextResponse.json({ proposal: await saveProposal((await params).id, await request.json()) });
  } catch (error) {
    return apiError(error);
  }
}
