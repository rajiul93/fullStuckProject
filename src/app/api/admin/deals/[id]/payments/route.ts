import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { addPayment } from '@/lib/server/deals';

type Context = { params: Promise<{ id: string }> };

/** Money the client paid; it also counts as income in the money book. */
export async function POST(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    await addPayment((await params).id, await request.json());
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
