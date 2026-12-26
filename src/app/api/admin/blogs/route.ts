import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { listForAdmin, savePost } from '@/lib/server/blogs';
import { apiError } from '@/lib/server/http';
import { revalidateBlogs } from '@/lib/server/revalidate';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json({ posts: await listForAdmin() }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    const post = await savePost(null, await request.json());
    revalidateBlogs();
    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
