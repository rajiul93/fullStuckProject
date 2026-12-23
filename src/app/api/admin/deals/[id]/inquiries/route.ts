import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { addInquiry } from '@/lib/server/deals';

type Context = { params: Promise<{ id: string }> };

/** A question for the client. */
export async function POST(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    return NextResponse.json({ inquiry: await addInquiry((await params).id, await request.json()) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
