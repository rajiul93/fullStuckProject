import 'server-only';
import { db } from './db';
import { HttpError } from './http';
import {
  categorySchema,
  categoryUpdateSchema,
  daySchema,
  ENTRY_KINDS,
  FINANCE_KINDS,
  KIND_INFO,
  monthText,
  type FinanceKind,
} from '../finance';

/** The money book: categories, a day's entries, the month's summary and running balances. */

const asDate = (text: string) => new Date(`${text}T00:00:00Z`);
const dayText = (date: Date) => date.toISOString().slice(0, 10);

/** Everything the page shows for one day and its month. */
export async function getBook(date: string, month: string) {
  monthText.parse(month);
  const [year, mon] = month.split('-').map(Number);
  const from = new Date(Date.UTC(year, mon - 1, 1));
  const to = new Date(Date.UTC(year, mon, 1));

  const [categories, dayEntries, day, monthEntries, balances, dayPayments, monthPayments] = await Promise.all([
    db.financeCategory.findMany({ orderBy: [{ kind: 'asc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }] }),
    db.financeEntry.findMany({ where: { date: asDate(date) }, select: { categoryId: true, side: true, amount: true, detail: true } }),
    db.financeDay.findUnique({ where: { date: asDate(date) } }),
    db.financeEntry.findMany({ where: { date: { gte: from, lt: to } }, select: { date: true, side: true, amount: true, category: { select: { id: true, kind: true } } } }),
    // Debts run across months: their balance is everything so far.
    db.financeEntry.groupBy({ by: ['categoryId', 'side'], where: { category: { kind: 'debt' } }, _sum: { amount: true } }),
    // Client payments (জমা on a deal) are income too, read from where they were entered.
    db.dealPayment.findMany({ where: { date: asDate(date) }, orderBy: { createdAt: 'asc' }, select: { id: true, dealId: true, label: true, amountBdt: true } }),
    db.dealPayment.findMany({ where: { date: { gte: from, lt: to } }, select: { date: true, amountBdt: true } }),
  ]);

  const totals = Object.fromEntries(FINANCE_KINDS.map((kind) => [kind, { in: 0, out: 0 }])) as Record<FinanceKind, { in: number; out: number }>;
  const byCategory: Record<string, number> = {};
  // Per day, for the month calendar: spent, earned, borrowed and repaid.
  const byDay: Record<string, { expense: number; income: number; borrowed: number; repaid: number }> = {};
  const daySums = (when: Date) => (byDay[dayText(when)] ??= { expense: 0, income: 0, borrowed: 0, repaid: 0 });
  for (const entry of monthEntries) {
    const amount = Number(entry.amount);
    const kind = entry.category.kind;
    totals[kind][entry.side as 'in' | 'out'] += amount;
    if (entry.side === 'in') byCategory[entry.category.id] = (byCategory[entry.category.id] ?? 0) + amount;
    const field = kind === 'expense' || kind === 'income' ? kind : kind === 'debt' ? (entry.side === 'in' ? 'borrowed' : 'repaid') : null;
    if (field) daySums(entry.date)[field] += amount;
  }
  for (const payment of monthPayments) {
    const amount = Number(payment.amountBdt);
    totals.income.in += amount;
    daySums(payment.date).income += amount;
  }
  const balance: Record<string, number> = {};
  for (const row of balances) balance[row.categoryId] = (balance[row.categoryId] ?? 0) + (row.side === 'in' ? 1 : -1) * Number(row._sum.amount ?? 0);

  return {
    date,
    month,
    categories,
    day: {
      note: day?.note ?? '',
      values: dayEntries.map((entry) => ({ categoryId: entry.categoryId, side: entry.side, amount: Number(entry.amount), detail: entry.detail })),
      payments: dayPayments.map(({ amountBdt, ...payment }) => ({ ...payment, amount: Number(amountBdt) })),
    },
    summary: {
      totals,
      // জমা this month: earned − spent − debts repaid. Borrowed money is owed, so it does not count.
      saved: totals.income.in - totals.expense.in - totals.debt.out,
      byCategory,
      days: Object.entries(byDay)
        .map(([day, sums]) => ({ day, ...sums }))
        .sort((a, b) => b.day.localeCompare(a.day)),
    },
    balance,
  };
}

/**
 * Saves one day in one go: what is typed replaces that day's entries (a blank or 0 removes one),
 * and the note. Only live categories, and only the directions their kind has.
 */
export async function saveDay(body: unknown) {
  const { date, note, values } = daySchema.parse(body);
  const ids = [...new Set(values.map((value) => value.categoryId))];
  const categories = await db.financeCategory.findMany({ where: { id: { in: ids } }, select: { id: true, kind: true } });
  const kindOf = new Map(categories.map((category) => [category.id, category.kind]));
  for (const value of values) {
    const kind = kindOf.get(value.categoryId);
    if (!kind) throw new HttpError(400, 'একটা ক্যাটাগরি আর নেই। পাতাটা আবার খোলো।');
    if (!KIND_INFO[kind].sides.some((side) => side.side === value.side)) throw new HttpError(400, 'এই ঘরে এই দিক নেই।');
  }
  const day = asDate(date);
  await db.$transaction([
    db.financeEntry.deleteMany({ where: { date: day } }),
    db.financeEntry.createMany({
      data: values.filter((value) => value.amount > 0).map((value) => ({ date: day, categoryId: value.categoryId, side: value.side, amount: value.amount, detail: value.detail || null })),
    }),
    note
      ? db.financeDay.upsert({ where: { date: day }, create: { date: day, note }, update: { note } })
      : db.financeDay.deleteMany({ where: { date: day } }),
  ]);
}

export async function createCategory(body: unknown) {
  const { name, kind } = categorySchema.parse(body);
  if (await db.financeCategory.findUnique({ where: { kind_name: { kind, name } } }))
    throw new HttpError(409, `"${name}" নামে ${KIND_INFO[kind].label}-এ আগেই একটা আছে।`);
  const last = await db.financeCategory.findFirst({ where: { kind }, orderBy: { sortOrder: 'desc' }, select: { sortOrder: true } });
  return db.financeCategory.create({ data: { name, kind, sortOrder: (last?.sortOrder ?? -1) + 1 } });
}

export async function updateCategory(id: string, body: unknown) {
  const data = categoryUpdateSchema.parse(body);
  const category = await db.financeCategory.findUnique({ where: { id } });
  if (!category) throw new HttpError(404, 'ক্যাটাগরি পাওয়া যায়নি।');
  if (data.name && data.name !== category.name && (await db.financeCategory.findUnique({ where: { kind_name: { kind: category.kind, name: data.name } } })))
    throw new HttpError(409, `"${data.name}" নামে আগেই একটা আছে।`);
  return db.financeCategory.update({ where: { id }, data });
}

/** Deletes a category with no entries; one that has entries can only be hidden. */
export async function deleteCategory(id: string) {
  const used = await db.financeEntry.count({ where: { categoryId: id } });
  if (used) throw new HttpError(409, 'এই ক্যাটাগরিতে হিসাব আছে, তাই মোছা যাবে না। লুকিয়ে রাখো।');
  const { count } = await db.financeCategory.deleteMany({ where: { id } });
  if (!count) throw new HttpError(404, 'ক্যাটাগরি পাওয়া যায়নি।');
}

/** A starting set (বাজার, যাতায়াত…) for the kinds that have no categories yet. */
export async function addStarterCategories() {
  const existing = new Set((await db.financeCategory.findMany({ select: { kind: true } })).map((category) => category.kind));
  const data = ENTRY_KINDS.filter((kind) => !existing.has(kind)).flatMap((kind) =>
    KIND_INFO[kind].examples.map((name, sortOrder) => ({ kind, name, sortOrder })),
  );
  if (data.length) await db.financeCategory.createMany({ data, skipDuplicates: true });
  return data.length;
}
