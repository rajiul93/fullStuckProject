import { z } from 'zod';

/** Blog posts (owner, 2026-12-26): written in the admin panel, shown at /blogs and /blogs/[slug]. */

export const MAX_TITLE_WORDS = 70;
export const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/** Pages that are files in the code, so no post may take their address. */
export const RESERVED_SLUGS = ['razorpay-magic-checkout-integration'];

/** The address made from a title: "How I Build Sites!" → how-i-build-sites. Bengali letters stay. */
export function slugify(title: string) {
  const words = title
    .normalize('NFC')
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter(Boolean);
  let slug = '';
  for (const word of words) {
    if (slug && slug.length + word.length + 1 > 80) break;
    slug = slug ? `${slug}-${word}` : word.slice(0, 80);
  }
  return slug || 'blog';
}

/** What the articles that began in the code carry for Google; the admin form does not show it. */
export type BlogSeo = { title?: string; description?: string; category?: string; keywords?: string[]; cta?: string; ctaHref?: string };

export const blogSchema = z
  .object({
  title: z
    .string()
    .trim()
    .min(1, 'টাইটেল লেখো।')
    .max(1000)
    .refine((title) => wordCount(title) <= MAX_TITLE_WORDS, `টাইটেল সর্বোচ্চ ${MAX_TITLE_WORDS} শব্দ।`),
  // A draft may still be without one.
  image: z.string().max(2000),
  // The editor's own format, loaded back when the post is edited.
  content: z.string().max(1_500_000),
  // The same text as a web page; cleaned again on the server.
  html: z.string().max(1_500_000),
  published: z.boolean().default(true),
})
  .refine((post) => !post.published || post.image, { message: 'থাম্বনেইল দাও।', path: ['image'] });
export type BlogInput = z.input<typeof blogSchema>;

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
export const htmlText = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .trim();

/** The first words of the post, for its card and for Google. */
export function excerpt(html: string, max = 160) {
  const text = htmlText(html.replace(/<pre[\s\S]*?<\/pre>/g, ' '));
  if (text.length <= max) return text;
  return `${text.slice(0, max).replace(/\s+\S*$/, '')}…`;
}
