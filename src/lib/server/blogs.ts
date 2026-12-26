import 'server-only';
import sanitizeHtml from 'sanitize-html';
import type { Prisma } from '@prisma/client';
import { db } from './db';
import { HttpError } from './http';
import { blogSchema, excerpt, RESERVED_SLUGS, slugify, type BlogSeo } from '../blog';

/** Blog posts: the admin's list and form, and what the public pages show. */

// Drafts that were never published have no date: they come first in the admin's list.
const newestFirst = [{ publishedAt: { sort: 'desc', nulls: 'first' } }, { id: 'desc' }] satisfies Prisma.BlogPostOrderByWithRelationInput[];

const safeValue = [/^[\w\s#%.,()+-]{1,120}$/];
const STYLES = ['color', 'background-color', 'text-align', 'vertical-align', 'width', 'height', 'padding', 'border', 'border-color', 'border-style', 'border-width'];

/** Only the tags, links and styles the editor makes. The page's own title is the h1, so h1 → h2. */
function cleanHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      'h2', 'h3', 'p', 'br', 'strong', 'em', 'u', 's', 'code', 'pre', 'blockquote', 'span', 'a', 'img', 'ul', 'ol', 'li',
      'table', 'colgroup', 'col', 'thead', 'tbody', 'tr', 'th', 'td',
    ],
    allowedAttributes: {
      '*': ['style'],
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height', 'loading'],
      td: ['colspan', 'rowspan'],
      th: ['colspan', 'rowspan'],
      col: ['width', 'span'],
    },
    allowedClasses: { '*': ['ql-align-*', 'ql-indent-*'] },
    allowedStyles: { '*': Object.fromEntries(STYLES.map((name) => [name, safeValue])) },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesByTag: { img: ['https'] },
    allowProtocolRelative: false,
    transformTags: {
      h1: 'h2',
      b: 'strong',
      i: 'em',
      a: (tagName, { href = '', ...attribs }) => ({
        tagName,
        attribs: /^https?:/i.test(href) ? { ...attribs, href, target: '_blank', rel: 'noopener noreferrer' } : { href },
      }),
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, alt: attribs.alt ?? '', loading: 'lazy' } }),
    },
  });
}

const imageUrls = (html: string) => [...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((match) => match[1].replace(/&amp;/g, '&'));

/** The title's address, with -2, -3… when another post has or had it. */
async function freeSlug(tx: Prisma.TransactionClient, title: string, ownId?: string) {
  const base = slugify(title);
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (RESERVED_SLUGS.includes(slug)) continue;
    const taken = await tx.blogPost.findFirst({
      where: { OR: [{ slug }, { oldSlugs: { has: slug } }], ...(ownId ? { id: { not: ownId } } : {}) },
      select: { id: true },
    });
    if (!taken) return slug;
  }
}

/**
 * Creates a post, or saves one, as a draft or published. A new title gives a new address; once the
 * post has been public, the old address leads to the new one.
 */
export async function savePost(id: string | null, body: unknown) {
  const { html: typed, ...data } = blogSchema.parse(body);
  const html = cleanHtml(typed);
  if (data.published && !excerpt(html) && !imageUrls(html).length) throw new HttpError(400, 'ব্লগের লেখা খালি।');

  return db.$transaction(async (tx) => {
    const before = id ? await tx.blogPost.findUnique({ where: { id } }) : null;
    if (id && !before) throw new HttpError(404, 'ব্লগটা পাওয়া যায়নি।');
    // Only pictures uploaded here: next/image refuses other sites, which would break the page.
    if (data.image && data.image !== before?.image && !(await tx.media.findFirst({ where: { url: data.image }, select: { id: true } })))
      throw new HttpError(400, 'থাম্বনেইলটা আবার upload করো।');

    const publishedAt = before?.publishedAt ?? (data.published ? new Date() : null);
    let saved: { id: string; slug: string };
    const select = { id: true, slug: true };
    if (!before) {
      saved = await tx.blogPost.create({ data: { ...data, html, publishedAt, slug: await freeSlug(tx, data.title) }, select });
    } else if (data.title === before.title) {
      saved = await tx.blogPost.update({ where: { id: before.id }, data: { ...data, html, publishedAt }, select });
    } else {
      const slug = await freeSlug(tx, data.title, before.id);
      // The page's Google title belonged to the old title.
      const seo = { ...((before.seo ?? {}) as BlogSeo), title: undefined };
      saved = await tx.blogPost.update({
        where: { id: before.id },
        data: {
          ...data,
          html,
          publishedAt,
          seo,
          slug,
          oldSlugs: [...new Set([...before.oldSlugs, ...(before.publishedAt ? [before.slug] : [])])].filter((old) => old !== slug),
        },
        select,
      });
    }

    // Its pictures are in use; ones taken out go back to "Unused uploads".
    const urls = [data.image, ...imageUrls(html)];
    await tx.media.updateMany({ where: { blogPostId: saved.id, url: { notIn: urls } }, data: { blogPostId: null } });
    await tx.media.updateMany({ where: { url: { in: urls } }, data: { blogPostId: saved.id } });
    return saved;
  });
}

export const listForAdmin = () =>
  db.blogPost.findMany({ orderBy: newestFirst, select: { id: true, slug: true, title: true, image: true, published: true } });

export async function getForAdmin(id: string) {
  const post = await db.blogPost.findUnique({ where: { id }, select: { id: true, slug: true, title: true, image: true, content: true, published: true } });
  if (!post) throw new HttpError(404, 'ব্লগটা পাওয়া যায়নি।');
  return post;
}

/** Deletes the post; its pictures become unused uploads. */
export async function deletePost(id: string) {
  await db.blogPost.delete({ where: { id } });
}

// ---------- Public pages ----------

/** The posts as cards, newest first. */
export async function listPosts(take?: number) {
  const posts = await db.blogPost.findMany({
    where: { published: true },
    orderBy: newestFirst,
    take,
    select: { slug: true, title: true, image: true, html: true, seo: true, updatedAt: true },
  });
  return posts.map(({ html, seo, ...post }) => {
    const { description, category } = (seo ?? {}) as BlogSeo;
    return { ...post, category: category ?? null, description: description ?? excerpt(html, 130) };
  });
}
export type BlogCard = Awaited<ReturnType<typeof listPosts>>[number];

/** The published post at this address, or the one that used to be there (its `slug` then differs). */
export async function getPost(slug: string) {
  const post =
    (await db.blogPost.findFirst({ where: { slug, published: true } })) ??
    (await db.blogPost.findFirst({ where: { oldSlugs: { has: slug }, published: true } }));
  if (!post) return null;
  const seo = (post.seo ?? {}) as BlogSeo;
  return { ...post, seo, publishedAt: post.publishedAt ?? post.updatedAt, summary: seo.description ?? excerpt(post.html) };
}
