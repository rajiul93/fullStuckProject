import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { decideEditRequest } from '@/lib/server/portal';

type Context = { params: Promise<{ id: string; requestId: string }> };

/** Approves (the client may then edit the proposal once) or declines a client's edit request. */
export async function PUT(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    const { id, requestId } = await params;
    await decideEditRequest(id, requestId, await request.json());
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
