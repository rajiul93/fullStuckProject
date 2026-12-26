import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { deleteInquiry, editAnswer } from '@/lib/server/deals';

type Context = { params: Promise<{ id: string; inquiryId: string }> };

/** Saves the owner's edit of the client's answer. */
export async function PUT(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    const { id, inquiryId } = await params;
    await editAnswer(id, inquiryId, await request.json());
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    const { id, inquiryId } = await params;
    await deleteInquiry(id, inquiryId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
