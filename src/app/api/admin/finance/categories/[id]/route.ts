import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { deleteCategory, updateCategory } from '@/lib/server/finance';

type Context = { params: Promise<{ id: string }> };

/** Rename, hide/show or reorder. */
export async function PUT(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    return NextResponse.json({ category: await updateCategory((await params).id, await request.json()) });
  } catch (error) {
    return apiError(error);
  }
}

/** Only a category with no entries. */
export async function DELETE(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    await deleteCategory((await params).id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
