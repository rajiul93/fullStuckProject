import { NextResponse } from 'next/server';
import { requireClient } from '@/lib/server/client-auth';
import { apiError } from '@/lib/server/http';
import { saveClientReview } from '@/lib/server/portal';

type Context = { params: Promise<{ id: string }> };

/** The client's review of this work: stars, text and an optional picture; sent again, it updates. */
export async function PUT(request: Request, { params }: Context) {
  try {
    const client = await requireClient(request);
    await saveClientReview(client.id, (await params).id, await request.json());
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
