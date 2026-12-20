import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { db } from '@/lib/server/db';
import { hashToken } from '@/lib/server/auth';
import { CLIENT_COOKIE } from '@/lib/server/client-auth';
import { apiError, assertSameOrigin } from '@/lib/server/http';

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const token = (await cookies()).get(CLIENT_COOKIE)?.value;
    if (token) await db.clientSession.deleteMany({ where: { tokenHash: hashToken(token) } });
    const response = NextResponse.json({ success: true });
    response.cookies.set(CLIENT_COOKIE, '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
    return response;
  } catch (error) {
    return apiError(error);
  }
}
