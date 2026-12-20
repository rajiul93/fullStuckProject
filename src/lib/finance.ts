import { z } from 'zod';

/**
 * Money book (owner, 2026-12-20): income, spending, savings and debts, typed in once at night.
 * Shared by the server and the page: the four kinds, their two directions, and the forms.
 */

export const FINANCE_KINDS = ['expense', 'income', 'saving', 'debt'] as const;
export type FinanceKind = (typeof FINANCE_KINDS)[number];
/**
 * The kinds typed in by hand. জমা is not typed (owner, 2026-12-20): it is worked out as
 * আয় − খরচ − দেনা শোধ. 'saving' stays in FINANCE_KINDS only so older rows still read.
 */
export const ENTRY_KINDS = ['expense', 'income', 'debt'] as const satisfies readonly FinanceKind[];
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

const toLatinDigits = (text: string) => text.replace(/[০-৯]/g, (digit) => String(BN_DIGITS.indexOf(digit)));

/**
 * What the owner typed in an amount box, worked out: a plain number ("১,২৫০", "1250.5"), or a sum
 * with words ("fish 30 + egg 40", "মাছ ৩০০ + ২ ডজন ডিম ১২০"). Each part between "+" counts its last
 * number, so "2 dozen egg 120" is 120. `detail` keeps the text when it was more than a number.
 * Blank → 0; a part with no number → NaN.
 */
export function parseEntry(text: string): { amount: number; detail: string | null } {
  const trimmed = text.trim();
  if (!trimmed) return { amount: 0, detail: null };
  const plain = toLatinDigits(trimmed).replace(/[,\s৳]/g, '');
  if (/^\d+(\.\d{1,2})?$/.test(plain)) return { amount: Number(plain), detail: null };
  let total = 0;
  for (const part of toLatinDigits(trimmed).split(/[+＋]/)) {
    if (!part.trim()) continue;
    const numbers = part.replace(/,/g, '').match(/\d+(\.\d{1,2})?/g);
    if (!numbers) return { amount: NaN, detail: trimmed };
    total += Number(numbers[numbers.length - 1]);
  }
  return { amount: Math.round(total * 100) / 100, detail: trimmed.slice(0, 300) };
}

/** Just the amount of what was typed (see parseEntry). */
export const parseAmount = (text: string) => parseEntry(text).amount;

export const taka = (amount: number) =>
  `৳${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/** Today in Bangladesh, as YYYY-MM-DD (the owner enters at night; UTC would still be "yesterday" until 6 am). */
export function todayInDhaka(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(now);
}

const dateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'তারিখ ঠিক নেই।');

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'নাম লেখো।').max(60),
  kind: z.enum(ENTRY_KINDS),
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
        // The typed sum, e.g. "fish 30 + egg 40"; null for a plain number.
        detail: z.string().trim().max(300).nullish(),
      }),
    )
    .max(500),
});
export type DayInput = z.input<typeof daySchema>;

export const monthText = z.string().regex(/^\d{4}-\d{2}$/, 'মাস ঠিক নেই।');
