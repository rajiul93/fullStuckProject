import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { deleteSocialLead, setOutreachStatus, updateSocialLead } from '@/lib/server/social-leads';

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    return NextResponse.json({ lead: await updateSocialLead((await params).id, await request.json()) });
  } catch (error) {
    return apiError(error);
  }
}

/** Only the outreach status, from the table. */
export async function PATCH(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    return NextResponse.json({ lead: await setOutreachStatus((await params).id, await request.json()) });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    await deleteSocialLead((await params).id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
