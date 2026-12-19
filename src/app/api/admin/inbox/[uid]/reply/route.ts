import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { parseUid, replyToMessage } from '@/lib/server/mailbox';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Context = { params: Promise<{ uid: string }> };
const replySchema = z.object({
  text: z.string().trim().min(1, 'Write a reply first.').max(20_000),
});

/** Sends a reply from the mailbox to this email's sender. */
export async function POST(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    const { text } = replySchema.parse(await request.json());
    const { to } = await replyToMessage(parseUid((await params).uid), text);
    return NextResponse.json({ success: true, to });
  } catch (error) {
    return apiError(error);
  }
}
