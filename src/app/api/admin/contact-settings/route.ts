import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/server/auth';
import { db } from '@/lib/server/db';
import { apiError } from '@/lib/server/http';
import { savedContactSettings } from '@/lib/server/contact-settings';
import { contactSettingsSchema } from '@/lib/project-validation';

export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    await requireAdmin();
    const saved = await savedContactSettings();
    return NextResponse.json(
      {
        settings: saved
          ? {
              serviceId: saved.serviceId,
              templateId: saved.templateId,
              publicKey: saved.publicKey,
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
    const data = contactSettingsSchema.parse(await request.json());
    await db.contactSettings.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...data },
      update: data,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
