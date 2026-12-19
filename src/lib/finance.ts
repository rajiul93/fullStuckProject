import { z } from 'zod';

/**
 * Money book (owner, 2026-12-20): income, spending, savings and debts, typed in once at night.
 * Shared by the server and the page: the four kinds, their two directions, and the forms.
 */

export const FINANCE_KINDS = ['expense', 'income', 'saving', 'debt'] as const;
export type FinanceKind = (typeof FINANCE_KINDS)[number];
export type Side = 'in' | 'out';

/**
 * `sides`: the inputs each category gets on the day. Spending and income have one; savings and
 * debts have both directions, so their balance adds up (saved − withdrawn, borrowed − repaid).
 * Full class names so Tailwind finds them.
 */
export const KIND_INFO: Record<FinanceKind, { label: string; hint: string; sides: { side: Side; label: string }[]; tone: string; text: string; examples: string[] }> = {
  expense: {
    label: 'খরচ',
    hint: 'আজ কোথায় কত খরচ হলো',
    sides: [{ side: 'in', label: 'খরচ' }],
    tone: 'border-t-rose-400 bg-rose-400/[0.04]',
    text: 'text-rose-300',
    examples: ['বাজার', 'খাওয়া', 'যাতায়াত', 'মোবাইল ও ইন্টারনেট', 'বিল', 'অন্যান্য'],
  },
  income: {
    label: 'আয়',
    hint: 'আজ কোথা থেকে কত এলো',
    sides: [{ side: 'in', label: 'আয়' }],
    tone: 'border-t-emerald-400 bg-emerald-400/[0.04]',
    text: 'text-emerald-300',
    examples: ['ক্লায়েন্ট পেমেন্ট', 'বেতন', 'অন্যান্য আয়'],
  },
  saving: {
    label: 'জমা',
    hint: 'কোথায় জমালে, কোথা থেকে তুললে',
    sides: [
      { side: 'in', label: 'জমালাম' },
      { side: 'out', label: 'তুললাম' },
    ],
    tone: 'border-t-sky-400 bg-sky-400/[0.04]',
    text: 'text-sky-300',
    examples: ['ব্যাংক', 'বিকাশ সেভিংস'],
  },
  debt: {
    label: 'দেনা',
    hint: 'কার কাছ থেকে নিলে, কাকে শোধ দিলে',
    sides: [
      { side: 'in', label: 'নিলাম' },
      { side: 'out', label: 'শোধ দিলাম' },
    ],
    tone: 'border-t-amber-400 bg-amber-400/[0.04]',
    text: 'text-amber-300',
    examples: [],
  },
};

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

/** "১,২৫০.৫০" or "1250.5" → 1250.5; blank → 0; anything else → NaN. */
export function parseAmount(text: string) {
  const plain = text
    .replace(/[০-৯]/g, (digit) => String(BN_DIGITS.indexOf(digit)))
    .replace(/[,\s৳]/g, '')
    .trim();
  if (!plain) return 0;
  return /^\d+(\.\d{1,2})?$/.test(plain) ? Number(plain) : NaN;
}

export const taka = (amount: number) =>
  `৳${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/** Today in Bangladesh, as YYYY-MM-DD (the owner enters at night; UTC would still be "yesterday" until 6 am). */
export function todayInDhaka(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(now);
}

const dateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'তারিখ ঠিক নেই।');

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'নাম লেখো।').max(60),
  kind: z.enum(FINANCE_KINDS),
});

export const categoryUpdateSchema = z.object({
  name: z.string().trim().min(1, 'নাম লেখো।').max(60).optional(),
  archived: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(10_000).optional(),
});

export const daySchema = z.object({
  date: dateText,
  note: z.string().trim().max(2000).default(''),
  values: z
    .array(
      z.object({
        categoryId: z.string().min(1).max(64),
        side: z.enum(['in', 'out']),
        amount: z.number().min(0).max(1e10),
      }),
    )
    .max(500),
});
export type DayInput = z.input<typeof daySchema>;

export const monthText = z.string().regex(/^\d{4}-\d{2}$/, 'মাস ঠিক নেই।');
