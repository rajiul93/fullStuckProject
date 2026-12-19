import 'server-only';
import { ImapFlow } from 'imapflow';
import { simpleParser, type AddressObject } from 'mailparser';
import MailComposer from 'nodemailer/lib/mail-composer';
import type { ContactSettings } from '@prisma/client';
import { decrypt } from './encryption';
import { HttpError } from './http';
import { savedContactSettings, transport } from './contact-settings';

/**
 * The admin inbox: reads the same mailbox the contact form sends from, over IMAP, and replies over
 * the saved SMTP login. Nothing is stored here; every request opens the mailbox, does its work and
 * logs out (serverless).
 *
 * The IMAP login is the SMTP one: Hostinger (and most hosts) use the same address and password,
 * with "imap." in place of "smtp." on port 993 over TLS. IMAP_HOST / IMAP_PORT override that.
 */

const PAGE_SIZE = 25;

export type Address = { name: string; address: string };
export type InboxItem = {
  uid: number;
  from: Address | null;
  subject: string;
  date: string | null;
  seen: boolean;
  answered: boolean;
};
export type InboxMessage = InboxItem & {
  to: Address[];
  cc: Address[];
  replyTo: Address | null;
  text: string;
  html: string | null;
  attachments: { filename: string; contentType: string; size: number }[];
};

/** A message UID from the URL. */
export function parseUid(value: string) {
  const uid = Number(value);
  if (!Number.isInteger(uid) || uid < 1) throw new HttpError(400, 'Unknown email.');
  return uid;
}

export function imapServer(settings: Pick<ContactSettings, 'host'>) {
  const host =
    process.env.IMAP_HOST ||
    (settings.host.startsWith('smtp.')
      ? `imap.${settings.host.slice(5)}`
      : settings.host);
  return { host, port: Number(process.env.IMAP_PORT) || 993 };
}

async function settingsOrThrow() {
  const settings = await savedContactSettings();
  if (!settings)
    throw new HttpError(
      400,
      'Save the mailbox login first: Settings → Email.',
    );
  return settings;
}

/** Opens INBOX (or another folder) for the length of `work`, then logs out. */
async function withMailbox<T>(
  settings: ContactSettings,
  work: (client: ImapFlow) => Promise<T>,
): Promise<T> {
  const client = new ImapFlow({
    ...imapServer(settings),
    secure: true,
    auth: { user: settings.username, pass: decrypt(settings.password) },
    logger: false,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });
  try {
    await client.connect();
  } catch (error) {
    throw new HttpError(502, `Could not open the mailbox: ${imapErrorMessage(error)}`);
  }
  try {
    return await work(client);
  } finally {
    await client.logout().catch(() => client.close());
  }
}

// Short, credential-free reason for the admin.
function imapErrorMessage(error: unknown) {
  const e = error as { authenticationFailed?: boolean; code?: string };
  if (e?.authenticationFailed) return 'wrong username or password.';
  if (e?.code === 'ENOTFOUND') return 'IMAP host not found.';
  if (e?.code === 'ETIMEDOUT' || e?.code === 'ECONNREFUSED')
    return 'could not connect to the IMAP server.';
  return 'connection failed.';
}

const firstAddress = (list?: { name?: string; address?: string }[]) =>
  list?.[0]?.address
    ? { name: list[0].name ?? '', address: list[0].address }
    : null;

const addresses = (value?: AddressObject | AddressObject[]) =>
  (Array.isArray(value) ? value : value ? [value] : [])
    .flatMap((group) => group.value)
    .filter((item) => item.address)
    .map((item) => ({ name: item.name ?? '', address: item.address! }));

const iso = (value?: Date | string) => (value ? new Date(value).toISOString() : null);

/** Newest first, PAGE_SIZE a page; with the total and the number unread. */
export async function listInbox(page = 1) {
  const settings = await settingsOrThrow();
  return withMailbox(settings, async (client) => {
    const lock = await client.getMailboxLock('INBOX');
    try {
      const total = client.mailbox ? client.mailbox.exists : 0;
      const status = await client.status('INBOX', { unseen: true });
      const end = total - (page - 1) * PAGE_SIZE;
      const items: InboxItem[] = [];
      if (end >= 1) {
        const start = Math.max(1, end - PAGE_SIZE + 1);
        for await (const message of client.fetch(`${start}:${end}`, {
          uid: true,
          envelope: true,
          flags: true,
          internalDate: true,
        })) {
          items.push({
            uid: message.uid,
            from: firstAddress(message.envelope?.from),
            subject: message.envelope?.subject || '(no subject)',
            date: iso(message.envelope?.date ?? message.internalDate),
            seen: Boolean(message.flags?.has('\\Seen')),
            answered: Boolean(message.flags?.has('\\Answered')),
          });
        }
      }
      return {
        messages: items.reverse(),
        total,
        unread: status ? (status.unseen ?? 0) : 0,
        page,
        pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
        mailbox: settings.username,
      };
    } finally {
      lock.release();
    }
  });
}

async function fetchParsed(client: ImapFlow, uid: number) {
  const message = await client.fetchOne(
    String(uid),
    { uid: true, source: true, flags: true },
    { uid: true },
  );
  if (!message || !message.source)
    throw new HttpError(404, 'That email is no longer in the inbox.');
  return { message, parsed: await simpleParser(message.source) };
}

/** One email, parsed; opening it marks it read. */
export async function readMessage(uid: number): Promise<InboxMessage> {
  const settings = await settingsOrThrow();
  return withMailbox(settings, async (client) => {
    const lock = await client.getMailboxLock('INBOX');
    try {
      const { message, parsed } = await fetchParsed(client, uid);
      await client.messageFlagsAdd(String(uid), ['\\Seen'], { uid: true });
      return {
        uid,
        from: addresses(parsed.from)[0] ?? null,
        to: addresses(parsed.to),
        cc: addresses(parsed.cc),
        replyTo: addresses(parsed.replyTo)[0] ?? null,
        subject: parsed.subject || '(no subject)',
        date: iso(parsed.date),
        seen: true,
        answered: Boolean(message.flags?.has('\\Answered')),
        text: parsed.text ?? '',
        // Shown only inside a sandboxed iframe with no scripts (see the inbox page).
        html: typeof parsed.html === 'string' ? parsed.html : null,
        attachments: parsed.attachments.map((file) => ({
          filename: file.filename || 'attachment',
          contentType: file.contentType,
          size: file.size,
        })),
      };
    } finally {
      lock.release();
    }
  });
}

const quote = (text: string) =>
  text
    .trim()
    .split('\n')
    .map((line) => `> ${line}`)
    .join('\n');

/**
 * Replies to one email from the mailbox itself: to its Reply-To (else From), "Re:" subject, threaded
 * with In-Reply-To/References, the original quoted below. Marks it answered and keeps a copy in the
 * Sent folder, since SMTP alone does not.
 */
export async function replyToMessage(uid: number, body: string) {
  const settings = await settingsOrThrow();
  return withMailbox(settings, async (client) => {
    const lock = await client.getMailboxLock('INBOX');
    let raw: Buffer;
    let to: string;
    try {
      const { parsed } = await fetchParsed(client, uid);
      const recipient = addresses(parsed.replyTo)[0] ?? addresses(parsed.from)[0];
      if (!recipient) throw new HttpError(400, 'This email has no address to reply to.');
      to = recipient.address;
      const subject = parsed.subject || '';
      const when = parsed.date ? parsed.date.toUTCString() : 'earlier';
      const who = addresses(parsed.from)[0];
      const mail = {
        from: { name: settings.fromName, address: settings.username },
        to: recipient,
        subject: /^re:/i.test(subject) ? subject : `Re: ${subject}`,
        text: `${body.trim()}\n\nOn ${when}, ${who ? `${who.name || who.address} <${who.address}>` : 'they'} wrote:\n${quote(parsed.text ?? '')}\n`,
        inReplyTo: parsed.messageId,
        references: [
          ...(Array.isArray(parsed.references)
            ? parsed.references
            : parsed.references
              ? [parsed.references]
              : []),
          ...(parsed.messageId ? [parsed.messageId] : []),
        ],
      };
      raw = await new MailComposer(mail).compile().build();
      await transport(settings).sendMail({ envelope: { from: settings.username, to: [to] }, raw });
      await client.messageFlagsAdd(String(uid), ['\\Answered'], { uid: true });
    } finally {
      lock.release();
    }
    // Best effort: a missing Sent folder must not turn a sent reply into an error.
    try {
      const sent = (await client.list()).find((folder) => folder.specialUse === '\\Sent');
      if (sent) await client.append(sent.path, raw, ['\\Seen']);
    } catch {
      /* the reply itself went out */
    }
    return { to };
  });
}
