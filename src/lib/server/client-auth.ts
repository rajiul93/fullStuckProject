import 'server-only';
import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { db } from './db';
import { hashToken } from './auth';
import { HttpError, assertSameOrigin } from './http';

/**
 * Client portal sessions: their own cookie and table, apart from the owner's admin login, so a
 * client session can never open /admin and an admin session is not a client.
 */
export const CLIENT_COOKIE = 'portfolio_client';
const SESSION_DAYS = 30;

export async function currentClient() {
  const token = (await cookies()).get(CLIENT_COOKIE)?.value;
  if (!token) return null;
  const session = await db.clientSession.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { account: { select: { id: true, email: true, name: true } } },
  });
  if (!session || session.expiresAt <= new Date()) return null;
  return session.account;
}

export async function requireClient(request?: Request) {
  if (request && request.method !== 'GET') assertSameOrigin(request);
  const client = await currentClient();
  if (!client) throw new HttpError(401, 'Please sign in to continue.');
  return client;
}

/** A new session; returns the cookie to set. */
export async function startClientSession(accountId: string) {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.clientSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db.clientSession.create({ data: { accountId, tokenHash: hashToken(token), expiresAt } });
  return {
    name: CLIENT_COOKIE,
    value: token,
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
      expires: expiresAt,
    },
  };
}
