import { execFileSync } from 'node:child_process';
import { expect, test } from '@playwright/test';
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient({ datasourceUrl: process.env.TEST_DATABASE_URL });
test.afterAll(() => db.$disconnect());

/** The admin's blog pages and what they put on the public site. Uploads to R2 are faked. */
test('blog posts are written, edited, renamed and deleted in the admin panel', async ({ page, baseURL }) => {
  test.setTimeout(240_000);
  const headers = { origin: baseURL! };
  await db.blogPost.deleteMany();
  await db.media.deleteMany({ where: { url: { startsWith: '/images/blog/' } } });
  // The articles that began in the code, as on the live site.
  const importBlogs = () =>
    execFileSync('node', ['--conditions=react-server', '--import', 'tsx', 'scripts/import-blogs.ts'], {
      env: { ...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL, DIRECT_URL: process.env.TEST_DATABASE_URL },
    }).toString();
  expect(importBlogs().match(/imported/g)).toHaveLength(4);
  expect(importBlogs()).not.toContain('imported');

  await page.request.post('/api/admin/login', { headers, data: { email: 'admin@portfolio.test', password: 'Portfolio-test-only-2026!' } });

  // The fake upload keeps the size of what was sent, and answers with a picture the site has.
  const sent: { type: string; width: number; height: number }[] = [];
  const pictures = ['/images/blog/seo-gtm.png', '/images/blog/zustand.png'];
  await db.media.createMany({ data: pictures.map((url) => ({ url, name: 'fixture' })) });
  await page.exposeFunction('recordUpload', (info: (typeof sent)[number]) => void sent.push(info));
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = async (input, init) => {
      if (String(input) === '/api/admin/media' && init?.body instanceof FormData) {
        const file = init.body.get('file') as File;
        const { width, height } = await createImageBitmap(file);
        await (window as unknown as { recordUpload: (info: object) => Promise<void> }).recordUpload({ type: file.type, width, height });
      }
      return original(input, init);
    };
  });
  await page.route('**/api/admin/media', (route) =>
    route.request().method() !== 'POST'
      ? route.continue()
      : route.fulfill({ status: 201, json: { image: { id: 'x', url: pictures[sent.length > 1 ? 1 : 0], name: 'fixture' } } }),
  );

  // The menu and the table.
  await page.goto('/admin');
  await page.getByRole('link', { name: 'Blogs', exact: true }).click();
  await expect(page.getByRole('row')).toHaveCount(5);
  await page.screenshot({ path: test.info().outputPath('table.png') });

  // A new post. The picture is not square, so the cropper opens.
  await page.getByRole('link', { name: 'নতুন ব্লগ' }).click();
  await page.getByLabel('থাম্বনেইলের ফাইল').setInputFiles('public/images/blog/security.png');
  await expect(page.getByRole('dialog')).toContainText('ছবিটা ১:১ করে কাটো');
  await page.waitForTimeout(500);
  await page.screenshot({ path: test.info().outputPath('crop.png') });
  await page.getByRole('button', { name: 'কেটে বসাও' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(sent[0].width).toBe(sent[0].height);
  expect(sent[0].width).toBeGreaterThan(500);

  const title = page.getByLabel(/টাইটেল/);
  const publish = page.getByRole('button', { name: 'Publish করো' });
  await title.fill(Array(71).fill('word').join(' '));
  await expect(publish).toBeDisabled();
  await title.fill("How I Build Sites, Fast & Safe!");
  await expect(page.getByText('/blogs/how-i-build-sites-fast-safe')).toBeVisible();

  const editor = page.locator('.ql-editor');
  await editor.click();
  await page.keyboard.type('Opening words of the post.\n');
  await page.locator('.ql-bullet, button.ql-list[value="bullet"]').first().click();
  await page.keyboard.type('First point\nSecond point\n\n');
  await page.locator('button.ql-code-block').click();
  await page.keyboard.type('const a = 1 < 2;\nrun(a);');
  await page.keyboard.press('Enter');
  await page.locator('button.ql-code-block').click(); // out of the code block
  await page.evaluate(() => document.querySelector('.ql-editor')!.scrollIntoView());
  const chooser = page.waitForEvent('filechooser');
  await page.locator('button.ql-image').click();
  await (await chooser).setFiles('public/images/blog/zustand.png');
  await expect(editor.locator('img')).toHaveCount(1);
  await page.locator('button.ql-table-better, .ql-table-better').first().click();
  await page.locator('.ql-table-select-list span').nth(11).click();
  await expect(editor.locator('table')).toHaveCount(1);
  await editor.locator('td').first().click();
  await page.keyboard.type('Cell one');
  await page.screenshot({ path: test.info().outputPath('form.png'), fullPage: true });
  await publish.click();
  await expect(page.getByRole('row')).toHaveCount(6);

  // View, on the public page and in the list.
  const view = page.getByRole('link', { name: 'View: How I Build Sites' });
  await expect(view).toHaveAttribute('href', '/blogs/how-i-build-sites-fast-safe');
  await page.goto('/blogs/how-i-build-sites-fast-safe');
  const body = page.locator('.blog-body');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How I Build Sites, Fast & Safe!');
  await expect(body.locator('ul > li')).toHaveText(['First point', 'Second point']);
  await expect(body.locator('pre')).toHaveText('const a = 1 < 2;\nrun(a);');
  await expect(body.locator('img')).toHaveCount(1);
  await expect(body.locator('td').first()).toHaveText('Cell one');
  await page.screenshot({ path: test.info().outputPath('post.png'), fullPage: true });
  await page.goto('/blogs');
  await expect(page.locator('.article-card')).toHaveCount(5);
  await page.screenshot({ path: test.info().outputPath('list.png') });
  await page.goto('/blog');
  await expect(page).toHaveURL(/\/blogs$/);
  expect(await db.media.count({ where: { blogPostId: { not: null } } })).toBe(2);
  expect(await (await page.request.get('/sitemap.xml')).text()).toContain('/blogs/how-i-build-sites-fast-safe');

  // An article from the code opens in the editor and comes out the same.
  const seed = await db.blogPost.findUniqueOrThrow({ where: { slug: 'web-security-nextjs-wordpress' } });
  const count = (html: string) => ['<h2', '<h3', '<p', '<li', '<ul', '<ol', '<pre', '<code'].map((tag) => `${tag} ${html.split(tag).length - 1}`);
  await page.goto('/admin/blogs');
  await page.getByRole('link', { name: 'Edit: Web Security' }).click();
  await expect(editor).toContainText('Frequently asked questions');
  await page.waitForTimeout(300);
  await title.fill('ওয়েব নিরাপত্তা গাইড');
  await editor.locator('p').first().click();
  await page.keyboard.press('Home');
  await page.keyboard.type('New. ');
  await page.getByRole('button', { name: 'সেভ করো' }).click();
  await expect(page.getByText('ব্লগ সেভ হলো')).toBeVisible();
  const edited = await db.blogPost.findUniqueOrThrow({ where: { id: seed.id } });
  expect(edited.html).toContain('New. ');
  expect(count(edited.html)).toEqual(count(seed.html));
  const text = (html: string) => html.replace(/<[^>]+>/g, '');
  expect(text(edited.html).replace('New. ', '')).toBe(text(seed.html));

  // Its new Bengali address works, and the old one leads there.
  expect(edited.slug).toBe('ওয়েব-নিরাপত্তা-গাইড'.normalize('NFC'));
  await page.goto('/blogs/web-security-nextjs-wordpress');
  expect(decodeURIComponent(page.url())).toContain(edited.slug);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('ওয়েব নিরাপত্তা গাইড');

  // Scripts never reach the page; a picture from another site is refused; signed out is refused.
  const post = { title: 'Unsafe', image: pictures[0], content: '', html: '<p onclick="x()">Hi<script>alert(1)</script><a href="javascript:alert(1)">go</a></p>' };
  const unsafe = await (await page.request.post('/api/admin/blogs', { headers, data: post })).json();
  expect((await db.blogPost.findUniqueOrThrow({ where: { id: unsafe.post.id } })).html).not.toMatch(/script|onclick/);
  expect((await page.request.post('/api/admin/blogs', { headers, data: { ...post, image: 'https://example.com/a.png' } })).status()).toBe(400);
  expect((await page.request.post('/api/admin/blogs', { headers, data: { ...post, title: Array(71).fill('a').join(' ') } })).status()).toBe(400);
  const twin = await (await page.request.post('/api/admin/blogs', { headers, data: post })).json();
  expect(twin.post.slug).toBe('unsafe-2');

  // Delete asks first.
  await page.goto('/admin/blogs');
  await page.getByRole('button', { name: 'Delete: How I Build Sites' }).click();
  await page.screenshot({ path: test.info().outputPath('delete.png') });
  await page.getByRole('button', { name: 'না', exact: true }).click();
  await expect(page.getByRole('link', { name: 'View: How I Build Sites' })).toBeVisible();
  await page.getByRole('button', { name: 'Delete: How I Build Sites' }).click();
  await page.getByRole('button', { name: 'হ্যাঁ, মুছে ফেলো' }).click();
  await expect(page.getByRole('link', { name: 'View: How I Build Sites' })).toBeHidden();
  expect((await page.request.get('/blogs/how-i-build-sites-fast-safe')).status()).toBe(404);

  // A draft needs only a title and stays off the site until it is published.
  await page.goto('/admin/blogs/new');
  await title.fill('Half written');
  await title.press('Enter');
  await expect(page).toHaveURL(/\/admin\/blogs\/(?!new)\w+$/);
  await expect(page.getByText('Draft', { exact: true })).toBeVisible();
  const publicStatus = async (slug: string) => (await page.request.get(`/blogs/${slug}`)).status();
  expect(await publicStatus('half-written')).toBe(404);
  expect(await (await page.request.get('/sitemap.xml')).text()).not.toContain('half-written');
  await publish.click();
  await expect(page.getByText('থাম্বনেইল দাও।')).toBeVisible();
  await title.fill('Fully written');
  await page.getByLabel('থাম্বনেইলের ফাইল').setInputFiles('public/images/blog/nextjs-square.png'); // square: no cropper
  await expect(page.getByAltText('থাম্বনেইল')).toBeVisible();
  await editor.click();
  await page.keyboard.type('Now it is done.');
  await page.screenshot({ path: test.info().outputPath('draft.png') });
  await page.getByRole('button', { name: 'Draft সেভ করো' }).click();
  await expect(page.getByText('Draft সেভ হলো').first()).toBeVisible();
  await page.goto('/admin/blogs');
  await expect(page.getByRole('row').nth(1)).toContainText('Fully writtenDraft');
  await expect(page.getByRole('link', { name: 'View: Fully written' })).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath('table-draft.png') });
  await page.getByRole('link', { name: 'Edit: Fully written' }).click();
  await publish.click();
  await expect(page.getByText('Published', { exact: true })).toBeVisible();
  expect(await publicStatus('fully-written')).toBe(200);
  expect(await publicStatus('half-written')).toBe(404); // never public, so nothing to lead from
  const { publishedAt } = await db.blogPost.findUniqueOrThrow({ where: { slug: 'fully-written' } });
  // Back to a draft and out again: off the site, and the first date is kept.
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'Draft-এ নাও' }).click();
  await expect(page.getByText('Draft', { exact: true })).toBeVisible();
  expect(await publicStatus('fully-written')).toBe(404);
  await publish.click();
  await expect(page.getByText('Published', { exact: true })).toBeVisible();
  expect((await db.blogPost.findUniqueOrThrow({ where: { slug: 'fully-written' } })).publishedAt).toEqual(publishedAt);

  await page.context().clearCookies();
  expect((await page.request.get('/api/admin/blogs')).status()).toBe(401);
});
