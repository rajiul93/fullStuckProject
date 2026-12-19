import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { saveDay } from '@/lib/server/finance';

/** Saves a whole day: every amount and the note, in one go. */
export async function PUT(request: Request) {
  try {
    await requireAdmin(request);
    await saveDay(await request.json());
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
