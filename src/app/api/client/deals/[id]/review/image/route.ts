import { NextResponse } from 'next/server';
import { requireClient } from '@/lib/server/client-auth';
import { apiError, HttpError } from '@/lib/server/http';
import { uploadReviewImage } from '@/lib/server/portal';
import { MAX_IMAGE_SIZE } from '@/lib/server/storage';

type Context = { params: Promise<{ id: string }> };

/** A picture for the client's review; returns its R2 URL. */
export async function POST(request: Request, { params }: Context) {
  try {
    const client = await requireClient(request);
    if (Number(request.headers.get('content-length') || 0) > MAX_IMAGE_SIZE + 65536)
      throw new HttpError(413, 'The picture must be under 4 MB.');
    const form = await request.formData();
    return NextResponse.json({ image: await uploadReviewImage(client.id, (await params).id, form.get('file')) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
