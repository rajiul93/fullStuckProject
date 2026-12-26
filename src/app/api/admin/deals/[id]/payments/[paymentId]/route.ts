import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { deletePayment } from '@/lib/server/deals';

type Context = { params: Promise<{ id: string; paymentId: string }> };

export async function DELETE(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    const { id, paymentId } = await params;
    await deletePayment(id, paymentId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
