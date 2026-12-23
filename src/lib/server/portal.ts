import 'server-only';
import { randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { db } from './db';
import { HttpError } from './http';
import { uploadImage } from './storage';
import { savedContactSettings, transport } from './contact-settings';
import { site, siteUrl } from '../site';
import { inviteEmail, ownerNoticeEmail } from '../portal-email';
import type { Currency } from '../deals';
import { richTextPlain } from '../rich-text';
import {
  answersSchema,
  CLIENT_VISIBLE_STATUSES,
  changePasswordSchema,
  clientProposalSchema,
  decideEditRequestSchema,
  reviewSchema,
} from '../portal';

/**
 * Client portal: the login email, what a client may see and change, and the owner's approval of
 * their edit requests. Mail goes out over the contact form's saved SMTP mailbox (Settings → Email).
 */

const oneLine = (value: string) => value.replace(/[\r\n]+/g, ' ');

// No 0/O, 1/l/I: easy to copy from an email by hand.
const PASSWORD_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
function newPassword(length = 12) {
  let password = '';
  for (let i = 0; i < length; i++) password += PASSWORD_CHARS[randomInt(PASSWORD_CHARS.length)];
  return password;
}

export type InviteResult = { sent: boolean; message: string };

/**
 * Emails the client their portal login and links the deal to their account.
 *
 * `stage`: the deal just moved to the proposal step; sent once per deal (portalInvitedAt). A new
 * client gets a new password; a client who already has an account (another deal) is told to use
 * the one they have. `resend`: the owner asked for it; always a fresh password.
 *
 * The mail goes first and the account is saved only after it was sent, so a failed mail never
 * leaves a password nobody received. Never throws: the step change has already been saved.
 */
export async function inviteClient(dealId: string, mode: 'stage' | 'resend'): Promise<InviteResult | null> {
  const deal = await db.deal.findUnique({
    where: { id: dealId },
    select: { id: true, title: true, clientName: true, clientEmail: true, portalInvitedAt: true },
  });
  if (!deal) return null;
  if (mode === 'stage' && deal.portalInvitedAt) return null;
  const note = (text: string) => db.dealNote.create({ data: { dealId, text } });

  if (!deal.clientEmail) {
    const message = 'ক্লায়েন্টের ইমেইল নেই, তাই portal-এর মেইল যায়নি। ইমেইল যোগ করে "Login মেইল পাঠাও" চাপো।';
    await note(message);
    return { sent: false, message };
  }
  const settings = await savedContactSettings();
  if (!settings) {
    const message = 'Mailbox সেভ করা নেই (Settings → Email), তাই portal-এর মেইল যায়নি।';
    await note(message);
    return { sent: false, message };
  }

  const email = deal.clientEmail.trim().toLowerCase();
  const existing = await db.clientAccount.findUnique({ where: { email }, select: { id: true } });
  const password = !existing || mode === 'resend' ? newPassword() : null;
  const loginUrl = `${siteUrl()}/client/login`;
  const name = oneLine(deal.clientName);
  const title = oneLine(deal.title);

  const mail = inviteEmail({ clientName: name, title, email, password, loginUrl, ownerName: site.name, siteUrl: siteUrl() });

  try {
    await transport(settings).sendMail({
      // Must be the mailbox itself, otherwise SPF/DKIM fail and it lands in spam. The saved name is
      // the contact form's ("Portfolio contact form"), so clients see the owner's own name instead.
      from: { name: site.name, address: settings.username },
      to: { name, address: email },
      ...mail,
    });
  } catch (error) {
    console.error('Portal email failed:', (error as { code?: string })?.code ?? 'unknown');
    const message = `${email}-এ portal-এর মেইল পাঠানো গেল না। পরে "Login মেইল পাঠাও" চাপো।`;
    await note(message);
    return { sent: false, message };
  }

  const passwordHash = password ? await bcrypt.hash(password, 12) : null;
  const account = await db.clientAccount.upsert({
    where: { email },
    create: { email, name: deal.clientName, passwordHash: passwordHash! },
    update: passwordHash ? { passwordHash } : {},
    select: { id: true },
  });
  // A new password signs the client out everywhere.
  if (passwordHash && existing) await db.clientSession.deleteMany({ where: { accountId: account.id } });
  await db.deal.update({
    where: { id: dealId },
    data: {
      clientAccountId: account.id,
      portalInvitedAt: new Date(),
      notes: {
        create: {
          text: password
            ? `Portal-এর login মেইল গেল ${email}-এ (নতুন পাসওয়ার্ডসহ)।`
            : `Portal-এর মেইল গেল ${email}-এ (আগের পাসওয়ার্ডই চলবে)।`,
        },
      },
    },
  });
  return { sent: true, message: `${email}-এ portal-এর login মেইল গেল।` };
}

/** Tells the owner a client asked to edit. Best effort: the request is saved either way. */
async function notifyOwner(dealId: string, title: string, clientName: string, message: string, kind: 'edit' | 'review' | 'answer' = 'edit') {
  const settings = await savedContactSettings();
  if (!settings) return;
  const link = `${siteUrl()}/admin/clients/${dealId}`;
  const mail = ownerNoticeEmail({ kind, clientName: oneLine(clientName), title: oneLine(title), message, link, ownerName: site.name, siteUrl: siteUrl() });
  try {
    await transport(settings).sendMail({
      from: { name: site.name, address: settings.username },
      to: settings.toEmail,
      ...mail,
    });
  } catch (error) {
    console.error('Edit request email failed:', (error as { code?: string })?.code ?? 'unknown');
  }
}

// ---------- What the signed-in client sees ----------

const visibleDeal = (accountId: string, dealId?: string) => ({
  ...(dealId ? { id: dealId } : {}),
  clientAccountId: accountId,
  status: { in: CLIENT_VISIBLE_STATUSES },
});

/** The client's own proposals, nothing else. */
export async function listClientDeals(accountId: string) {
  const deals = await db.deal.findMany({
    where: visibleDeal(accountId),
    orderBy: { statusChangedAt: 'desc' },
    select: {
      id: true,
      title: true,
      status: true,
      proposal: { select: { price: true, currency: true, deadline: true, updatedAt: true } },
      review: { select: { rating: true, text: true, imageUrl: true } },
      _count: { select: { inquiries: { where: { answer: null } } } },
    },
  });
  return deals.map(({ _count, ...deal }) => ({
    ...deal,
    openQuestions: _count.inquiries,
    proposal: deal.proposal && {
      price: deal.proposal.price === null ? null : Number(deal.proposal.price),
      currency: deal.proposal.currency as Currency,
      deadline: deal.proposal.deadline ? deal.proposal.deadline.toISOString().slice(0, 10) : null,
      updatedAt: deal.proposal.updatedAt.toISOString(),
    },
  }));
}

/** One of the client's own deals, or 404 (the same for another client's deal: no hint it exists). */
export async function getClientDeal(accountId: string, dealId: string) {
  const deal = await db.deal.findFirst({
    where: visibleDeal(accountId, dealId),
    select: {
      id: true,
      title: true,
      status: true,
      proposal: { select: { price: true, currency: true, advancePercent: true, deadline: true, content: true, updatedAt: true } },
      editRequests: { orderBy: { createdAt: 'desc' }, select: { id: true, message: true, status: true, createdAt: true } },
      inquiries: { orderBy: { createdAt: 'asc' }, select: { id: true, question: true, answer: true } },
    },
  });
  if (!deal) throw new HttpError(404, 'This proposal was not found.');
  return {
    ...deal,
    proposal: deal.proposal && {
      ...deal.proposal,
      price: deal.proposal.price === null ? null : Number(deal.proposal.price),
      deadline: deal.proposal.deadline ? deal.proposal.deadline.toISOString().slice(0, 10) : null,
      updatedAt: deal.proposal.updatedAt.toISOString(),
    },
    editRequests: deal.editRequests.map((request) => ({ ...request, createdAt: request.createdAt.toISOString() })),
    // One edit waits for review at a time; the client can edit again once it is applied or rejected.
    canEdit: !deal.editRequests.some((request) => request.status === 'submitted'),
  };
}

/** The client's own visible deal with no edit already waiting for review, or an error. */
async function editableDeal(accountId: string, dealId: string) {
  const deal = await db.deal.findFirst({
    where: visibleDeal(accountId, dealId),
    select: { id: true, title: true, clientName: true, editRequests: { where: { status: 'submitted' }, select: { id: true }, take: 1 } },
  });
  if (!deal) throw new HttpError(404, 'This proposal was not found.');
  if (deal.editRequests.length) throw new HttpError(409, 'Your last changes are still waiting for review.');
  return deal;
}

/** A proposal as the client proposed it, stored on the request until the owner reviews it. */
export type ProposedProposal = {
  price: number | null;
  currency: Currency;
  advancePercent: number | null;
  deadline: string | null;
  content: string;
};

/**
 * The client's edit, allowed once per approved request: the whole proposal (price, advance,
 * deadline, body) but not the owner's own status. It does not touch the live proposal: it waits on
 * the request ("submitted") until the owner reviews and applies or rejects it.
 */
export async function saveClientProposal(accountId: string, dealId: string, body: unknown) {
  const deal = await editableDeal(accountId, dealId);
  const { content, note, ...data } = clientProposalSchema.parse(body);
  // Only Quill's Delta is kept: the editor loads it back and renders it itself. Any HTML the
  // browser sent is dropped, so a client can never put markup into the owner's admin.
  let delta: unknown;
  try {
    delta = (JSON.parse(content) as { delta?: unknown }).delta;
  } catch {
    delta = undefined;
  }
  if (!delta || typeof delta !== 'object' || !Array.isArray((delta as { ops?: unknown }).ops))
    throw new HttpError(400, 'The proposal text could not be read. Reload the page and try again.');
  const proposed: ProposedProposal = { ...data, content: JSON.stringify({ v: 1, delta, html: '' }) };
  const message = note || 'Edited the proposal.';
  await db.$transaction([
    db.proposalEditRequest.create({ data: { dealId, message, status: 'submitted', proposed, submittedAt: new Date() } }),
    db.dealNote.create({ data: { dealId, text: `ক্লায়েন্ট proposal এডিট করে review-এ পাঠালো${note ? `: ${note}` : '।'}` } }),
  ]);
  await notifyOwner(dealId, deal.title, deal.clientName, `${message}\n\nThe client edited the proposal and sent it for review. Apply or reject it in admin.`);
}

/** An image in the client's edit, uploaded like the owner's, while they can edit. */
export async function uploadClientImage(accountId: string, dealId: string, file: FormDataEntryValue | null) {
  await editableDeal(accountId, dealId);
  const image = await uploadImage(file);
  await db.media.update({ where: { id: image.id }, data: { dealId } });
  return image;
}

/** An image for the client's review (their photo or a screenshot), uploaded like proposal images. */
export async function uploadReviewImage(accountId: string, dealId: string, file: FormDataEntryValue | null) {
  const deal = await db.deal.findFirst({ where: visibleDeal(accountId, dealId), select: { id: true } });
  if (!deal) throw new HttpError(404, 'This proposal was not found.');
  const image = await uploadImage(file);
  await db.media.update({ where: { id: image.id }, data: { dealId } });
  return image;
}

/** Saves (or updates) the client's review of this work and tells the owner. */
export async function saveClientReview(accountId: string, dealId: string, body: unknown) {
  const deal = await db.deal.findFirst({
    where: visibleDeal(accountId, dealId),
    select: { id: true, title: true, clientName: true, review: { select: { id: true } } },
  });
  if (!deal) throw new HttpError(404, 'This proposal was not found.');
  const data = reviewSchema.parse(body);
  // Only a picture uploaded for this deal, never any outside link.
  if (data.imageUrl && !(await db.media.findFirst({ where: { url: data.imageUrl, dealId }, select: { id: true } })))
    throw new HttpError(400, 'Please upload the picture again.');
  await db.clientReview.upsert({ where: { dealId }, create: { dealId, ...data }, update: data });
  await db.dealNote.create({
    data: { dealId, text: `ক্লায়েন্ট review ${deal.review ? 'বদলালো' : 'দিলো'}: ${'★'.repeat(data.rating)}${'☆'.repeat(5 - data.rating)} ${data.text}` },
  });
  await notifyOwner(dealId, deal.title, deal.clientName, `${'★'.repeat(data.rating)}${'☆'.repeat(5 - data.rating)} (${data.rating}/5)\n\n${data.text}`, 'review');
}

/**
 * Saves the client's answers to the owner's questions, new or changed, and tells the owner once for
 * all of them. A question deleted in the meantime is skipped.
 */
export async function answerInquiries(accountId: string, dealId: string, body: unknown) {
  const deal = await db.deal.findFirst({
    where: visibleDeal(accountId, dealId),
    select: { id: true, title: true, clientName: true, inquiries: { select: { id: true, question: true, answer: true } } },
  });
  if (!deal) throw new HttpError(404, 'This proposal was not found.');
  const { answers } = answersSchema.parse(body);
  const changed = answers.flatMap(({ id, answer }) => {
    const inquiry = deal.inquiries.find((item) => item.id === id);
    return inquiry && inquiry.answer !== answer ? [{ id, answer, question: inquiry.question }] : [];
  });
  if (!changed.length) return;
  const answeredAt = new Date();
  await db.$transaction(changed.map(({ id, answer }) => db.inquiry.updateMany({ where: { id, dealId }, data: { answer, answeredAt } })));
  await notifyOwner(dealId, deal.title, deal.clientName, changed.map(({ question, answer }) => `${richTextPlain(question)}\n→ ${richTextPlain(answer)}`).join('\n\n'), 'answer');
}

export async function changeClientPassword(accountId: string, body: unknown) {
  const { current, next } = changePasswordSchema.parse(body);
  const account = await db.clientAccount.findUnique({ where: { id: accountId }, select: { passwordHash: true } });
  if (!account || !(await bcrypt.compare(current, account.passwordHash)))
    throw new HttpError(400, 'The current password is not correct.');
  await db.clientAccount.update({ where: { id: accountId }, data: { passwordHash: await bcrypt.hash(next, 12) } });
}

// ---------- The owner's side (admin callers only) ----------

const DECISIONS = {
  // Before the client edits: let them edit once, or say no.
  approve: { from: ['pending'], to: 'approved', note: 'ক্লায়েন্টের এডিট রিকোয়েস্ট approve করলাম।' },
  decline: { from: ['pending', 'approved'], to: 'declined', note: 'ক্লায়েন্টের এডিট রিকোয়েস্ট না করলাম।' },
  // After they edited: put their version live, or drop it.
  apply: { from: ['submitted'], to: 'done', note: 'ক্লায়েন্টের এডিট review করে apply করলাম।' },
  reject: { from: ['submitted'], to: 'rejected', note: 'ক্লায়েন্টের এডিট review করে বাতিল করলাম।' },
} as const;

/** The owner's decision on a client's edit request (see DECISIONS for which step allows which). */
export async function decideEditRequest(dealId: string, requestId: string, body: unknown) {
  const { action } = decideEditRequestSchema.parse(body);
  const decision = DECISIONS[action];
  const request = await db.proposalEditRequest.findFirst({ where: { id: requestId, dealId }, select: { status: true, proposed: true } });
  if (!request) throw new HttpError(404, 'রিকোয়েস্টটা পাওয়া যায়নি।');
  if (!(decision.from as readonly string[]).includes(request.status))
    throw new HttpError(409, 'এই রিকোয়েস্টের সিদ্ধান্ত আগেই হয়ে গেছে।');
  const now = new Date();
  await db.$transaction(async (tx) => {
    const { count } = await tx.proposalEditRequest.updateMany({
      where: { id: requestId, status: request.status },
      data: { status: decision.to, ...(action === 'apply' || action === 'reject' ? { doneAt: now } : { decidedAt: now }) },
    });
    if (!count) throw new HttpError(409, 'এই রিকোয়েস্টের সিদ্ধান্ত আগেই হয়ে গেছে।');
    if (action === 'apply') {
      const { deadline, ...proposed } = request.proposed as ProposedProposal;
      const row = { ...proposed, deadline: deadline ? new Date(`${deadline}T00:00:00Z`) : null };
      await tx.proposal.upsert({ where: { dealId }, create: { dealId, ...row }, update: row });
    }
    await tx.dealNote.create({ data: { dealId, text: decision.note } });
  });
}
