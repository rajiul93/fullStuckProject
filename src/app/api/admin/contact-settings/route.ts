import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { apiError } from '@/lib/server/http';
import {
  saveContactSettings,
  savedContactSettings,
} from '@/lib/server/contact-settings';

export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    await requireAdmin();
    const saved = await savedContactSettings();
    return NextResponse.json(
      {
        // The password is never sent back to the browser.
        settings: saved
          ? {
              host: saved.host,
              port: saved.port,
              secure: saved.secure,
              username: saved.username,
              fromName: saved.fromName,
              toEmail: saved.toEmail,
              hasPassword: true,
            }
          : null,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return apiError(error);
  }
}
export async function PUT(request: Request) {
  try {
    await requireAdmin(request);
    await saveContactSettings(await request.json());
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
