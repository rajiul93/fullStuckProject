import { NextResponse } from 'next/server';
import { requireClient } from '@/lib/server/client-auth';
import { apiError } from '@/lib/server/http';
import { changeClientPassword } from '@/lib/server/portal';

export async function PUT(request: Request) {
  try {
    const client = await requireClient(request);
    await changeClientPassword(client.id, await request.json());
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
