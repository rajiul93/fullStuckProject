import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { deleteNote } from '@/lib/server/deals';

type Context = { params: Promise<{ id: string; noteId: string }> };

export async function DELETE(request: Request, { params }: Context) {
  try {
    await requireAdmin(request);
    const { id, noteId } = await params;
    await deleteNote(id, noteId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
