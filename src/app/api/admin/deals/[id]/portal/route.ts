import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { inviteClient } from '@/lib/server/portal';

type Context = { params: Promise<{ id: string }> };

/** Emails the client their portal login again, with a new password (forgotten, or the first mail failed). */
export async function POST(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    return NextResponse.json({ invite: await inviteClient((await params).id, 'resend') });
  } catch (error) {
    return apiError(error);
  }
}
