import { NextResponse } from 'next/server';
import { apiError, HttpError } from '@/lib/server/http';
import { sendContactMessage } from '@/lib/server/contact-settings';
import { contactMessageSchema } from '@/lib/project-validation';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Best-effort per-instance limit so one visitor cannot drain the mailbox's sending quota.
const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();
function rateLimit(request: Request) {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW)
    throw new HttpError(429, 'Too many messages. Please try again later.');
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
}

// Block cross-site posts; accept the site URL or whichever host served the page (www or not).
function assertOwnOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const allowed = [
    new URL(request.url).origin,
    process.env.NEXT_PUBLIC_SITE_URL &&
      new URL(process.env.NEXT_PUBLIC_SITE_URL).origin,
  ];
  if (!origin || !allowed.includes(origin))
    throw new HttpError(403, 'Invalid request origin.');
}

export async function POST(request: Request) {
  try {
    assertOwnOrigin(request);
    rateLimit(request);
    const message = contactMessageSchema.parse(await request.json());
    await sendContactMessage(message);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof HttpError || error instanceof SyntaxError)
      return apiError(error);
    if ((error as Error)?.name === 'ZodError')
      return NextResponse.json(
        { error: 'Please check the form and try again.' },
        { status: 400 },
      );
    console.error(
      'Contact message failed:',
      (error as { code?: string })?.code ?? 'unknown',
    );
    return NextResponse.json(
      { error: 'Your message could not be sent.' },
      { status: 502 },
    );
  }
}
