import 'server-only';
import nodemailer from 'nodemailer';
import type { ContactSettings } from '@prisma/client';
import { z } from 'zod';
import { db } from './db';
import { decrypt, encrypt } from './encryption';
import { HttpError } from './http';
import {
  contactMessageSchema,
  contactSettingsSchema,
} from '../project-validation';

export async function savedContactSettings() {
  return db.contactSettings.findUnique({ where: { id: 'default' } });
}

/** SMTP for the saved mailbox; also used to send inbox replies (mailbox.ts). */
export function transport(settings: ContactSettings) {
  return nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: { user: settings.username, pass: decrypt(settings.password) },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
}

/** Validates, checks the SMTP login works, then saves. Blank password keeps the saved one. */
export async function saveContactSettings(body: unknown) {
  const { password, ...data } = contactSettingsSchema.parse(body);
  const current = await savedContactSettings();
  if (!password && !current)
    throw new HttpError(400, 'The mailbox password is required the first time.');
  const row = {
    ...data,
    password: password ? encrypt(password) : current!.password,
  };
  const settings: ContactSettings = {
    id: 'default',
    ...row,
    updatedAt: new Date(),
  };
  try {
    await transport(settings).verify();
  } catch (error) {
    throw new HttpError(
      400,
      `Could not sign in to the SMTP server: ${smtpErrorMessage(error)}`,
    );
  }
  await db.contactSettings.upsert({
    where: { id: 'default' },
    create: { id: 'default', ...row },
    update: row,
  });
}

// Short, credential-free reason for the admin (e.g. wrong password, wrong port).
function smtpErrorMessage(error: unknown) {
  const code = (error as { code?: string; responseCode?: number })?.code;
  if (code === 'EAUTH') return 'wrong username or password.';
  if (code === 'ETIMEDOUT' || code === 'ESOCKET' || code === 'ECONNECTION')
    return 'could not connect. Check the host, port and SSL setting.';
  if (code === 'EDNS') return 'host name not found.';
  return 'connection failed.';
}

const oneLine = (value: string) => value.replace(/[\r\n]+/g, ' ');
const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ]!,
  );

export async function sendContactMessage(
  message: z.infer<typeof contactMessageSchema>,
) {
  const settings = await savedContactSettings();
  if (!settings)
    throw new HttpError(503, 'The contact form is not configured yet.');
  const name = oneLine(message.name);
  await transport(settings).sendMail({
    // Must be the mailbox itself, otherwise SPF/DKIM fail and it lands in spam.
    from: { name: settings.fromName, address: settings.username },
    to: settings.toEmail,
    replyTo: { name, address: message.email },
    subject: `New message from ${name}`,
    text: `Name: ${name}\nEmail: ${message.email}\n\n${message.message}`,
    html: `<p><strong>Name:</strong> ${escapeHtml(name)}<br><strong>Email:</strong> ${escapeHtml(message.email)}</p><p style="white-space:pre-wrap">${escapeHtml(message.message)}</p>`,
  });
}
