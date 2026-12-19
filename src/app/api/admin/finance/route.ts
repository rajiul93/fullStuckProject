import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import { getBook } from '@/lib/server/finance';
import { todayInDhaka } from '@/lib/finance';

export const dynamic = 'force-dynamic';

/** ?date=YYYY-MM-DD (default today in Dhaka) and ?month=YYYY-MM (default the date's month). */
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const params = new URL(request.url).searchParams;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') ?? '') ? params.get('date')! : todayInDhaka();
    const month = params.get('month') ?? date.slice(0, 7);
    return NextResponse.json(await getBook(date, month), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return apiError(error);
  }
}
