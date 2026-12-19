import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { listInbox } from '@/lib/server/mailbox';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** The newest emails in the mailbox, a page at a time (?page=2 for older). */
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const page = Math.max(1, Math.min(1000, Number(new URL(request.url).searchParams.get('page')) || 1));
    return NextResponse.json(await listInbox(page), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return apiError(error);
  }
}
