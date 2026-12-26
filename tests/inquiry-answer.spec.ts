import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient({ datasourceUrl: process.env.TEST_DATABASE_URL });
test.afterAll(() => db.$disconnect());
const rich = (insert: string) => JSON.stringify({ v: 1, delta: { ops: [{ insert }] } });

test('the owner tidies a client answer and the client words stay in the timeline', async ({ page, baseURL }) => {
  const headers = { origin: baseURL! };
  await page.request.post('/api/admin/login', { headers, data: { email: 'admin@portfolio.test', password: 'Portfolio-test-only-2026!' } });
  const answeredAt = new Date('2026-12-20T10:00:00Z');
  const deal = await db.deal.create({
    data: {
      title: 'Answer site',
      clientName: 'Test Client',
      proposal: { create: { content: 'x' } }, // so the page opens on Inquiry
      inquiries: { create: { question: rich('What do you need?\n'), answer: rich('i want webste fast\n'), answeredAt } },
    },
    include: { inquiries: true },
  });
  const url = `/api/admin/deals/${deal.id}/inquiries/${deal.inquiries[0].id}`;

  await page.goto(`/admin/clients/${deal.id}`);
  const editor = page.getByLabel('ক্লায়েন্টের উত্তর');
  await page.getByRole('button', { name: 'উত্তর এডিট' }).click();
  await expect(editor).toHaveText('i want webste fast');
  await editor.fill('Thrown away');
  await page.getByRole('button', { name: 'না', exact: true }).click();
  await expect(page.getByText('i want webste fast')).toBeVisible();

  await page.getByRole('button', { name: 'উত্তর এডিট' }).click();
  await expect(editor).toHaveText('i want webste fast');
  await editor.fill('I need a fast website.');
  await page.screenshot({ path: test.info().outputPath('edit.png') });
  await page.getByRole('button', { name: 'সেভ করো', exact: true }).click();
  await expect(editor).toHaveCount(0);
  await expect(page.getByText('I need a fast website.')).toBeVisible();
  await page.screenshot({ path: test.info().outputPath('saved.png') });

  const saved = await db.inquiry.findUniqueOrThrow({ where: { id: deal.inquiries[0].id } });
  expect(saved.answer).toContain('I need a fast website.');
  expect(saved.answeredAt).toEqual(answeredAt);
  await page.getByRole('tab', { name: 'টাইমলাইন' }).click();
  await expect(page.getByText('আগে ছিল: i want webste fast')).toBeVisible();

  // An answer the client changed meanwhile, an empty one, and someone signed out are all refused.
  const put = (data: object) => page.request.put(url, { headers, data }).then((response) => response.status());
  expect(await put({ answer: rich('Late\n'), was: rich('i want webste fast\n') })).toBe(409);
  expect(await put({ answer: rich('\n'), was: saved.answer })).toBe(400);
  await page.context().clearCookies();
  expect(await put({ answer: rich('X\n'), was: saved.answer })).toBe(401);
});
