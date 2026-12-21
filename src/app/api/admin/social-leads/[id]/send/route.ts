import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { sendToClients } from '@/lib/server/social-leads';

/** Sends the lead to the clients board. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireAdmin(request);
    return NextResponse.json({ deal: await sendToClients((await params).id) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
