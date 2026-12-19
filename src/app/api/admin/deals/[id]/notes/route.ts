import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { addNote } from '@/lib/server/deals';

type Context = { params: Promise<{ id: string }> };

/** A dated line in the timeline. */
export async function POST(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    return NextResponse.json({ note: await addNote((await params).id, await request.json()) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
