import 'server-only';
import type { Prisma } from '@prisma/client';
import { db } from './db';
import { HttpError } from './http';
import { uploadImage } from './storage';
import { inviteClient } from './portal';
import { CLIENT_VISIBLE_STATUSES } from '../portal';
import { richTextPlain } from '../rich-text';
import {
  answerEditSchema,
  dealSchema,
  inquirySchema,
  money,
  noteSchema,
  OPEN_STATUSES,
  paymentSchema,
  proposalSchema,
  STATUS_INFO,
  statusSchema,
  WON_STATUSES,
  type Currency,
} from '../deals';

/** Clients: leads, projects, their timeline and proposal. Admin-only callers (the API routes). */

const proposalSelect = {
  price: true,
  currency: true,
  advancePercent: true,
  deadline: true,
  status: true,
} satisfies Prisma.ProposalSelect;

// Prisma's Decimal and Date don't survive JSON as numbers/plain dates: flatten them here.
type ProposalRow = { price: Prisma.Decimal | null; deadline: Date | null };
const plainProposal = <T extends ProposalRow>(proposal: T) => ({
  ...proposal,
  price: proposal.price === null ? null : Number(proposal.price),
  deadline: proposal.deadline ? proposal.deadline.toISOString().slice(0, 10) : null,
});

async function dealOr404(id: string) {
  const deal = await db.deal.findUnique({ where: { id }, select: { id: true, status: true } });
  if (!deal) throw new HttpError(404, 'এই কাজটা পাওয়া যায়নি।');
  return deal;
}

/** The board: every deal with its proposal's price and deadline, newest step change first. */
export async function listDeals() {
  const deals = await db.deal.findMany({
    orderBy: { statusChangedAt: 'desc' },
    select: {
      id: true,
      title: true,
      clientName: true,
      company: true,
      source: true,
      budget: true,
      status: true,
      statusChangedAt: true,
      proposal: { select: proposalSelect },
      _count: { select: { notes: true } },
    },
  });
  const rows = deals.map((deal) => ({ ...deal, proposal: deal.proposal ? plainProposal(deal.proposal) : null }));

  // Summary: open leads, active work, won value per currency, deadlines in the next 7 days.
  const today = new Date().toISOString().slice(0, 10);
  const inAWeek = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
  const won: Record<Currency, number> = { BDT: 0, USD: 0 };
  for (const deal of rows)
    if (WON_STATUSES.includes(deal.status) && deal.proposal?.price) won[deal.proposal.currency] += deal.proposal.price;
  return {
    deals: rows,
    summary: {
      open: rows.filter((deal) => OPEN_STATUSES.includes(deal.status)).length,
      active: rows.filter((deal) => deal.status === 'confirmed' || deal.status === 'in_progress').length,
      won,
      dueSoon: rows
        .filter(
          (deal) =>
            (deal.status === 'confirmed' || deal.status === 'in_progress') &&
            deal.proposal?.deadline &&
            deal.proposal.deadline <= inAWeek,
        )
        .map((deal) => ({ id: deal.id, title: deal.title, deadline: deal.proposal!.deadline!, overdue: deal.proposal!.deadline! < today }))
        .sort((a, b) => a.deadline.localeCompare(b.deadline)),
    },
  };
}

/** One deal with its whole timeline and proposal. */
export async function getDeal(id: string) {
  const deal = await db.deal.findUnique({
    where: { id },
    include: {
      notes: { orderBy: { createdAt: 'desc' } },
      proposal: true,
      clientAccount: { select: { email: true } },
      editRequests: { orderBy: { createdAt: 'desc' } },
      inquiries: { orderBy: { createdAt: 'asc' } },
      payments: { orderBy: [{ date: 'desc' }, { createdAt: 'desc' }] },
      review: true,
    },
  });
  if (!deal) throw new HttpError(404, 'এই কাজটা পাওয়া যায়নি।');
  return {
    ...deal,
    proposal: deal.proposal ? plainProposal(deal.proposal) : null,
    payments: deal.payments.map(({ id, date, amount, currency, amountBdt }) => ({
      id,
      date: date.toISOString().slice(0, 10),
      amount: Number(amount),
      currency,
      amountBdt: Number(amountBdt),
    })),
  };
}

export async function createDeal(body: unknown) {
  const data = dealSchema.parse(body);
  return db.deal.create({
    data: { ...data, notes: { create: { text: 'Lead যোগ করা হলো।' } } },
    select: { id: true },
  });
}

/**
 * Saves the client's details. When the email changes on a deal whose client already got the portal
 * email (and can see it), the login goes to the new address at once, with a new password.
 */
export async function updateDeal(id: string, body: unknown) {
  const before = await db.deal.findUnique({ where: { id }, select: { clientEmail: true, status: true, portalInvitedAt: true } });
  if (!before) throw new HttpError(404, 'এই কাজটা পাওয়া যায়নি।');
  const data = dealSchema.parse(body);
  await db.deal.update({ where: { id }, data });
  const changed = (data.clientEmail ?? '').toLowerCase() !== (before.clientEmail ?? '').toLowerCase();
  if (changed && data.clientEmail && before.portalInvitedAt && CLIENT_VISIBLE_STATUSES.includes(before.status))
    return inviteClient(id, 'resend');
  return null;
}

/**
 * Moves a deal to another step and writes the change in its timeline. The first move to the
 * proposal step emails the client their portal login (once per deal); its outcome is returned.
 */
export async function setDealStatus(id: string, body: unknown) {
  const current = await dealOr404(id);
  const { status, cancelReason } = statusSchema.parse(body);
  if (status === current.status) return null;
  const line = `ধাপ বদলালো: ${STATUS_INFO[current.status].label} → ${STATUS_INFO[status].label}${status === 'cancelled' && cancelReason ? ` (কারণ: ${cancelReason})` : ''}`;
  await db.deal.update({
    where: { id },
    data: {
      status,
      cancelReason: status === 'cancelled' ? cancelReason : null,
      statusChangedAt: new Date(),
      notes: { create: { text: line } },
    },
  });
  return status === 'proposal' ? inviteClient(id, 'stage') : null;
}

/** Deletes the deal, its timeline and proposal. Its payments stay in the money book as income. Its images become unused uploads (deletable there). */
export async function deleteDeal(id: string) {
  await dealOr404(id);
  await db.deal.delete({ where: { id } });
}

export async function addNote(dealId: string, body: unknown) {
  await dealOr404(dealId);
  const { text } = noteSchema.parse(body);
  return db.dealNote.create({ data: { dealId, text } });
}

export async function deleteNote(dealId: string, noteId: string) {
  const { count } = await db.dealNote.deleteMany({ where: { id: noteId, dealId } });
  if (!count) throw new HttpError(404, 'নোটটা পাওয়া যায়নি।');
}

/** A question for the client, answered in their portal. */
export async function addInquiry(dealId: string, body: unknown) {
  await dealOr404(dealId);
  const { question } = inquirySchema.parse(body);
  return db.inquiry.create({ data: { dealId, question } });
}

/**
 * Rewrites a client's answer in the owner's words. What it said before goes into the timeline
 * (which the client does not see), so the client's own words are never lost.
 */
export async function editAnswer(dealId: string, inquiryId: string, body: unknown) {
  const { answer, was } = answerEditSchema.parse(body);
  await db.$transaction(async (tx) => {
    const inquiry = await tx.inquiry.findFirst({ where: { id: inquiryId, dealId }, select: { question: true } });
    if (!inquiry) throw new HttpError(404, 'প্রশ্নটা পাওয়া যায়নি।');
    // Matched on the old text: an answer the client changed meanwhile is not overwritten.
    const { count } = await tx.inquiry.updateMany({ where: { id: inquiryId, dealId, answer: was }, data: { answer } });
    if (!count) throw new HttpError(409, 'ক্লায়েন্ট এর মধ্যে উত্তরটা বদলেছে। পাতাটা আবার খুলে দেখো।');
    if (answer === was) return;
    const text = `ক্লায়েন্টের উত্তর গুছিয়ে লিখলাম।\nপ্রশ্ন: ${richTextPlain(inquiry.question)}\nআগে ছিল: ${richTextPlain(was)}`;
    await tx.dealNote.create({ data: { dealId, text } });
  });
}

export async function deleteInquiry(dealId: string, inquiryId: string) {
  const { count } = await db.inquiry.deleteMany({ where: { id: inquiryId, dealId } });
  if (!count) throw new HttpError(404, 'প্রশ্নটা পাওয়া যায়নি।');
}

/** Money the client paid (জমা), noted in the timeline. The money book reads it as income. */
export async function addPayment(dealId: string, body: unknown) {
  const deal = await db.deal.findUnique({ where: { id: dealId }, select: { title: true, clientName: true } });
  if (!deal) throw new HttpError(404, 'এই কাজটা পাওয়া যায়নি।');
  const { date, ...data } = paymentSchema.parse(body);
  await db.$transaction([
    db.dealPayment.create({ data: { ...data, dealId, date: new Date(`${date}T00:00:00Z`), label: `${deal.clientName} · ${deal.title}` } }),
    db.dealNote.create({ data: { dealId, text: `জমা পেলাম ${money(data.amount, data.currency)} (${date})` } }),
  ]);
}

export async function deletePayment(dealId: string, paymentId: string) {
  await db.$transaction(async (tx) => {
    const payment = await tx.dealPayment.findFirst({ where: { id: paymentId, dealId } });
    if (!payment) throw new HttpError(404, 'জমাটা পাওয়া যায়নি।');
    await tx.dealPayment.delete({ where: { id: paymentId } });
    const text = `জমা মুছলাম ${money(Number(payment.amount), payment.currency)} (${payment.date.toISOString().slice(0, 10)})`;
    await tx.dealNote.create({ data: { dealId, text } });
  });
}

export async function saveProposal(dealId: string, body: unknown) {
  await dealOr404(dealId);
  const { deadline, ...data } = proposalSchema.parse(body);
  const row = { ...data, deadline: deadline ? new Date(`${deadline}T00:00:00Z`) : null };
  const saved = await db.proposal.upsert({
    where: { dealId },
    create: { dealId, ...row },
    update: row,
  });
  return plainProposal(saved);
}

/** An image for the proposal: uploaded to R2 like project images, then tied to this deal. */
export async function uploadDealImage(dealId: string, file: FormDataEntryValue | null) {
  await dealOr404(dealId);
  const image = await uploadImage(file);
  await db.media.update({ where: { id: image.id }, data: { dealId } });
  return image;
}
