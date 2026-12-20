import { NextResponse } from 'next/server';
import { requireClient } from '@/lib/server/client-auth';
import { apiError } from '@/lib/server/http';
import { saveClientProposal } from '@/lib/server/portal';

type Context = { params: Promise<{ id: string }> };

/** The client's edit of their proposal; only with an approved edit request, which it closes. */
export async function PUT(request: Request, { params }: Context) {
  try {
    const client = await requireClient(request);
    await saveClientProposal(client.id, (await params).id, await request.json());
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
