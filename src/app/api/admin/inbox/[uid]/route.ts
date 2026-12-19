import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { parseUid, readMessage } from '@/lib/server/mailbox';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Context = { params: Promise<{ uid: string }> };

/** One email (opening it marks it read). */
export async function GET(_request: Request, { params }: Context) {
  try {
    await requireAdmin();
    const message = await readMessage(parseUid((await params).uid));
    return NextResponse.json({ message }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return apiError(error);
  }
}
