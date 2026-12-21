import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { createSocialLead, listSocialLeads } from '@/lib/server/social-leads';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json({ leads: await listSocialLeads() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    return NextResponse.json({ lead: await createSocialLead(await request.json()) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
