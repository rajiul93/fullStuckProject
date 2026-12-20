import { NextResponse } from 'next/server';
import { requireClient } from '@/lib/server/client-auth';
import { apiError } from '@/lib/server/http';
import { createEditRequest } from '@/lib/server/portal';

type Context = { params: Promise<{ id: string }> };

/** The client asks to change their proposal; the owner approves it in admin. */
export async function POST(request: Request, { params }: Context) {
  try {
    const client = await requireClient(request);
    await createEditRequest(client.id, (await params).id, await request.json());
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
