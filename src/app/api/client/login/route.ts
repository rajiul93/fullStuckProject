import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { db } from '@/lib/server/db';
import { hashToken } from '@/lib/server/auth';
import { startClientSession } from '@/lib/server/client-auth';
import { apiError, assertSameOrigin, HttpError } from '@/lib/server/http';
import { clientLoginSchema } from '@/lib/portal';

/** Client portal sign in; at most 10 tries per email in 15 minutes (shared LoginAttempt table). */
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { email, password } = clientLoginSchema.parse(await request.json());
    const identifier = hashToken(`client:${email}`);
    const cutoff = new Date(Date.now() - 15 * 60 * 1000);
    await db.loginAttempt.deleteMany({ where: { startedAt: { lt: cutoff } } });
    const attempt = await db.loginAttempt.upsert({
      where: { identifier },
      create: { identifier },
      update: { count: { increment: 1 } },
    });
    if (attempt.count > 10) throw new HttpError(429, 'Too many sign-in attempts. Try again in 15 minutes.');
    const account = await db.clientAccount.findUnique({ where: { email } });
    // Compare against a dummy hash when there is no account, so timing does not reveal who has one.
    const valid = await bcrypt.compare(password, account?.passwordHash || '$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW');
    if (!account || !valid) throw new HttpError(401, 'Incorrect email or password.');
    const cookie = await startClientSession(account.id);
    await db.loginAttempt.deleteMany({ where: { identifier } });
    const response = NextResponse.json({ success: true });
    response.cookies.set(cookie.name, cookie.value, cookie.options);
    return response;
  } catch (error) {
    return apiError(error);
  }
}
