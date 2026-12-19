import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { addStarterCategories, createCategory } from '@/lib/server/finance';

/** A new category, or `{ starter: true }` for the starting set. */
export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    const body = await request.json();
    if (body?.starter === true) return NextResponse.json({ added: await addStarterCategories() });
    return NextResponse.json({ category: await createCategory(body) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
