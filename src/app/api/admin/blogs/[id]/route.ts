import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { deletePost, getForAdmin, savePost } from '@/lib/server/blogs';
import { apiError } from '@/lib/server/http';
import { revalidateBlogs } from '@/lib/server/revalidate';

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    await requireAdmin();
    return NextResponse.json({ post: await getForAdmin((await params).id) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return apiError(error);
  }
}

export async function PUT(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    const post = await savePost((await params).id, await request.json());
    revalidateBlogs();
    return NextResponse.json({ post });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    await deletePost((await params).id);
    revalidateBlogs();
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
