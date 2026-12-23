import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { deleteInquiry } from '@/lib/server/deals';

type Context = { params: Promise<{ id: string; inquiryId: string }> };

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
