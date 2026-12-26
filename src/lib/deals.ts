import { z } from 'zod';
import { todayInDhaka } from './finance';
import { richText } from './rich-text';

/**
 * Clients: one freelancer's leads and projects (owner, 2026-12-19). Shared by the server and the
 * pages: the steps a deal goes through, their labels, and the shape of each form.
 */

export const DEAL_STATUSES = [
  'lead',
  'contacted',
  'proposal',
  'confirmed',
  'in_progress',
  'delivered',
  'cancelled',
] as const;
export type DealStatus = (typeof DEAL_STATUSES)[number];

/**
 * Each step's colour: `tone` the dot, `column` the board column (a coloured top edge and a faint
 * tint), `card` the left edge of its cards. Full class names so Tailwind finds them.
 */
export const STATUS_INFO: Record<DealStatus, { label: string; hint: string; tone: string; column: string; card: string }> = {
  lead: { label: 'Lead', hint: 'নতুন, এখনো কথা হয়নি', tone: 'bg-slate-400', column: 'border-t-slate-400 bg-slate-400/[0.04]', card: 'border-l-slate-400' },
  contacted: { label: 'কথা হয়েছে', hint: 'যোগাযোগ চলছে', tone: 'bg-sky-400', column: 'border-t-sky-400 bg-sky-400/[0.05]', card: 'border-l-sky-400' },
  proposal: { label: 'Proposal পাঠানো', hint: 'উত্তরের অপেক্ষায়', tone: 'bg-violet-400', column: 'border-t-violet-400 bg-violet-400/[0.05]', card: 'border-l-violet-400' },
  confirmed: { label: 'Confirmed', hint: 'কাজ নিশ্চিত', tone: 'bg-emerald-400', column: 'border-t-emerald-400 bg-emerald-400/[0.05]', card: 'border-l-emerald-400' },
  in_progress: { label: 'কাজ চলছে', hint: 'এখন করছি', tone: 'bg-amber-400', column: 'border-t-amber-400 bg-amber-400/[0.05]', card: 'border-l-amber-400' },
  delivered: { label: 'Delivered', hint: 'কাজ শেষ', tone: 'bg-teal-400', column: 'border-t-teal-400 bg-teal-400/[0.05]', card: 'border-l-teal-400' },
  cancelled: { label: 'Cancelled', hint: 'বাতিল', tone: 'bg-rose-400', column: 'border-t-rose-400 bg-rose-400/[0.05]', card: 'border-l-rose-400' },
};

/** Still to win: counted as open leads. */
export const OPEN_STATUSES: DealStatus[] = ['lead', 'contacted', 'proposal'];
/** Won: their proposal prices are the confirmed value. */
export const WON_STATUSES: DealStatus[] = ['confirmed', 'in_progress', 'delivered'];

export const SOURCES = ['Upwork', 'Fiverr', 'Facebook', 'LinkedIn', 'Contact form', 'Email', 'Referral', 'Other'];

export const CURRENCIES = ['BDT', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];
export const CURRENCY_SIGN: Record<Currency, string> = { BDT: '৳', USD: '$' };

export const PROPOSAL_STATUSES = ['draft', 'sent', 'accepted', 'declined'] as const;
export const PROPOSAL_STATUS_LABEL: Record<(typeof PROPOSAL_STATUSES)[number], string> = {
  draft: 'Draft',
  sent: 'পাঠানো',
  accepted: 'রাজি',
  declined: 'রাজি না',
};

export function money(amount: number | null | undefined, currency: Currency) {
  if (amount === null || amount === undefined) return '—';
  return `${CURRENCY_SIGN[currency]}${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((value) => value || null);

export const dealSchema = z.object({
  title: z.string().trim().min(1, 'কাজের নাম দাও।').max(160),
  clientName: z.string().trim().min(1, 'ক্লায়েন্টের নাম দাও।').max(120),
  clientEmail: z
    .string()
    .trim()
    .max(254)
    .optional()
    .refine((value) => !value || z.email().safeParse(value).success, 'ইমেইল ঠিক নেই।')
    .transform((value) => value || null),
  clientPhone: optionalText(40),
  company: optionalText(120),
  source: optionalText(60),
  budget: optionalText(60),
  summary: optionalText(4000),
});
export type DealInput = z.input<typeof dealSchema>;

export const statusSchema = z
  .object({
    status: z.enum(DEAL_STATUSES),
    cancelReason: optionalText(500),
  })
  .refine((value) => value.status !== 'cancelled' || value.cancelReason, {
    message: 'বাতিলের কারণ লেখো।',
    path: ['cancelReason'],
  });

export const noteSchema = z.object({
  text: z.string().trim().min(1, 'কিছু লেখো।').max(4000),
});

export const inquirySchema = z.object({
  question: richText(4000, 'প্রশ্নটা লেখো।'),
});

/** The owner's tidied version of a client's answer; `was` is the answer it was written from. */
export const answerEditSchema = z.object({
  answer: richText(8000, 'উত্তরটা খালি রাখা যাবে না।'),
  was: z.string().max(100_000),
});

/** A client's payment. `amountBdt` is what it came to in taka; for a BDT payment it is the amount. */
export const paymentSchema = z
  .object({
    amount: z.number().min(0.01, 'কত জমা দিল, লেখো।').max(9_999_999_999),
    currency: z.enum(CURRENCIES),
    amountBdt: z.number().min(0.01, 'টাকায় কত পেলে, লেখো।').max(9_999_999_999),
    date: z.iso.date('জমার তারিখ ঠিক নেই।').refine((date) => date <= todayInDhaka(), 'জমার তারিখ আজকের পরে হতে পারে না।'),
  })
  .transform((value) => (value.currency === 'BDT' ? { ...value, amountBdt: value.amount } : value));

export const proposalSchema = z.object({
  price: z.number().min(0).max(1e10).nullable(),
  currency: z.enum(CURRENCIES),
  advancePercent: z.number().int().min(0).max(100).nullable(),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Deadline-এর তারিখ ঠিক নেই।')
    .nullable(),
  status: z.enum(PROPOSAL_STATUSES),
  // JSON {v, delta, html} from the editor; images are R2 links, so this stays small.
  content: z.string().max(1_000_000),
});
export type ProposalInput = z.input<typeof proposalSchema>;
