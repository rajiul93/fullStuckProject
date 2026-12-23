import { NextResponse } from 'next/server';
import { requireClient } from '@/lib/server/client-auth';
import { apiError } from '@/lib/server/http';
import { answerInquiries } from '@/lib/server/portal';

type Context = { params: Promise<{ id: string }> };

/** The client's answers to the owner's questions; sent again, they update. */
export async function PUT(request: Request, { params }: Context) {
  try {
    const client = await requireClient(request);
    await answerInquiries(client.id, (await params).id, await request.json());
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
