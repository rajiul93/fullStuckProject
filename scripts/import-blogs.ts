import 'dotenv/config';
import { blogPosts, type BlogBlock } from '../src/content/blog-seed';
import { db } from '../src/lib/server/db';

// Copies the articles that were written in the code into the database, once, so they can be
// edited in the admin panel. A slug that is already there is left alone.
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const inline = (text: string) =>
  escape(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');

function blockHtml(block: BlogBlock) {
  switch (block.type) {
    case 'p':
      return `<p>${inline(block.text)}</p>`;
    case 'code':
      return `<pre><code>${escape(block.code)}</code></pre>`;
    default:
      return `<${block.type}>${block.items.map((item) => `<li>${inline(item)}</li>`).join('')}</${block.type}>`;
  }
}

async function main() {
  for (const post of blogPosts) {
    if (await db.blogPost.findFirst({ where: { OR: [{ slug: post.slug }, { oldSlugs: { has: post.slug } }] } })) {
      console.log(`exists   ${post.slug}`);
      continue;
    }
    const html = [
      `<p>${inline(post.lead)}</p>`,
      ...post.sections.flatMap((section) => [`<h2>${inline(section.heading)}</h2>`, ...section.blocks.map(blockHtml)]),
      '<h2>Frequently asked questions</h2>',
      ...post.faqs.flatMap(({ q, a }) => [`<h3>${inline(q)}</h3>`, `<p>${inline(a)}</p>`]),
    ].join('');
    await db.blogPost.create({
      data: {
        slug: post.slug,
        title: post.title,
        image: post.image,
        content: html,
        html,
        seo: { title: post.seoTitle, description: post.description, category: post.category, keywords: post.keywords, cta: post.cta, ctaHref: post.ctaHref },
        // Same day: a minute apart keeps the order they had.
        publishedAt: new Date(new Date(post.published).getTime() - post.id * 60_000 + 3_600_000),
      },
    });
    console.log(`imported ${post.slug}`);
  }
}

main()
  .catch((error: unknown) => {
    console.error('Blog import failed:', error instanceof Error ? error.message : 'UnknownError');
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
