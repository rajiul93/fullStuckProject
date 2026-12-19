import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError, HttpError } from '@/lib/server/http';
import { uploadDealImage } from '@/lib/server/deals';
import { MAX_IMAGE_SIZE } from '@/lib/server/storage';

type Context = { params: Promise<{ id: string }> };

/** An image pasted or inserted into the proposal editor; returns its R2 URL. */
export async function POST(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    if (Number(request.headers.get('content-length') || 0) > MAX_IMAGE_SIZE + 65536)
      throw new HttpError(413, 'প্রতিটা ছবি ৪ MB-এর মধ্যে হতে হবে।');
    const form = await request.formData();
    return NextResponse.json({ image: await uploadDealImage((await params).id, form.get('file')) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
