import { NextResponse } from 'next/server';
import { apiError } from '@/lib/server/http';
import { contactConfig } from '@/lib/server/contact-settings';

// Public: EmailJS IDs and public key are meant to be used from the browser.
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const config = await contactConfig();
    if (!config)
      return NextResponse.json(
        { error: 'Contact form is not configured.' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } },
      );
    return NextResponse.json(config, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    return apiError(error);
  }
}
