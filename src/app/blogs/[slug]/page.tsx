import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { cache } from 'react';
import { PortfolioShell } from '@/components/portfolio/shell';
import { Eyebrow } from '@/components/portfolio/section-heading';
import { htmlText } from '@/lib/blog';
import { getPost, listPosts } from '@/lib/server/blogs';
import { site, siteUrl } from '@/lib/site';

type Params = { params: Promise<{ slug: string }> };

// Cached; saving a post in the admin panel refreshes it immediately.
export const revalidate = 300;

// Posts known at build time; later ones are made on their first visit.
export async function generateStaticParams() {
  const posts = await listPosts().catch(() => []);
  return posts.filter((post) => /^[\w-]+$/.test(post.slug)).map((post) => ({ slug: post.slug }));
}

// Next gives a Bengali address still encoded.
const findPost = cache(async (param: string) => {
  try {
    return await getPost(decodeURIComponent(param));
  } catch (error) {
    if (error instanceof URIError) return null;
    throw error;
  }
});
type Post = NonNullable<Awaited<ReturnType<typeof getPost>>>;
const postPath = (post: Post) => `/blogs/${encodeURIComponent(post.slug)}`;
const pageTitle = (post: Post) => post.seo.title ?? `${post.title} — Rajiul Rayhan`;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const post = await findPost((await params).slug);
  if (!post) return {};
  const path = postPath(post);
  const title = pageTitle(post);
  return {
    title: { absolute: title },
    description: post.summary,
    keywords: post.seo.keywords,
    authors: [{ name: site.name, url: siteUrl() }],
    alternates: { canonical: path },
    openGraph: {
      type: 'article',
      url: path,
      title,
      description: post.summary,
      publishedTime: post.publishedAt.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      authors: [site.name],
      images: [post.image],
    },
    twitter: {
      title,
      description: post.summary,
      images: [post.image],
    },
  };
}

/** Question and answer pairs under a "Frequently asked questions" heading, for Google. */
function faqs(html: string) {
  const section = html.split(/<h2[^>]*>\s*Frequently asked questions\s*<\/h2>/i)[1]?.split('<h2')[0] ?? '';
  return [...section.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/g)].map(([, q, a]) => ({ q: htmlText(q), a: htmlText(a) }));
}

function structuredData(post: Post) {
  const url = siteUrl();
  const pageUrl = `${url}${postPath(post)}`;
  const questions = faqs(post.html);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${pageUrl}#article`,
        headline: pageTitle(post),
        description: post.summary,
        url: pageUrl,
        image: new URL(post.image, url).href,
        datePublished: post.publishedAt.toISOString(),
        dateModified: post.updatedAt.toISOString(),
        keywords: post.seo.keywords?.join(', '),
        author: { '@id': `${url}/#person` },
        publisher: { '@id': `${url}/#person` },
        mainEntityOfPage: pageUrl,
      },
      {
        '@type': 'Person',
        '@id': `${url}/#person`,
        name: site.name,
        alternateName: site.alternateNames,
        url,
        jobTitle: 'Full-Stack Developer',
        sameAs: site.sameAs,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: url },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${url}/blogs` },
          { '@type': 'ListItem', position: 3, name: post.title, item: pageUrl },
        ],
      },
      ...(questions.length
        ? [
            {
              '@type': 'FAQPage',
              mainEntity: questions.map(({ q, a }) => ({
                '@type': 'Question',
                name: q,
                acceptedAnswer: { '@type': 'Answer', text: a },
              })),
            },
          ]
        : []),
    ],
  };
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Asia/Dhaka',
});

export default async function BlogPostPage({ params }: Params) {
  const { slug } = await params;
  const post = await findPost(slug);
  if (!post) notFound();
  // An address from before the title changed.
  if (post.slug !== decodeURIComponent(slug)) permanentRedirect(postPath(post));
  const others = (await listPosts(9)).filter((p) => p.slug !== post.slug).slice(0, 8);

  return (
    <PortfolioShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData(post)).replace(/</g, '\\u003c'),
        }}
      />
      <main id="main-content" className="portfolio-container seo-page">
        <article className="seo-article">
          <header className="seo-header">
            <Link href="/blogs" className="portfolio-text-link blog-back-link">
              <ArrowLeft size={15} /> All articles
            </Link>
            <Eyebrow>{post.seo.category ?? 'Blog'}</Eyebrow>
            <h1>{pageTitle(post).replace(/ — Rajiul Rayhan$/, '')}</h1>
            <p className="blog-byline">
              By <Link href="/">Rajiul Rayhan</Link> ·{' '}
              <time dateTime={post.publishedAt.toISOString()}>
                {dateFormat.format(post.publishedAt)}
              </time>
            </p>
          </header>

          {/* Cleaned when it was saved (cleanHtml in lib/server/blogs.ts). */}
          <section className="blog-body" dangerouslySetInnerHTML={{ __html: post.html }} />

          <section className="seo-cta">
            <h2>
              Work with <span className="lime">Rajiul Rayhan</span>
            </h2>
            <p>{post.seo.cta ?? 'Have a website or web app in mind? Tell me about it and I will reply with a plan.'}</p>
            <div className="seo-actions">
              <Link href={post.seo.ctaHref ?? '/contact'} className="portfolio-button button-primary">
                Start a conversation <ArrowUpRight size={16} />
              </Link>
              <Link href="/#projects" className="portfolio-button button-secondary">
                See my work
              </Link>
            </div>
          </section>

          {others.length > 0 && (
            <section>
              <h2>More articles</h2>
              <ul>
                {others.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/blogs/${p.slug}`}>{p.title}</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      </main>
    </PortfolioShell>
  );
}
