import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import { PortfolioShell } from '@/components/portfolio/shell';
import { Eyebrow } from '@/components/portfolio/section-heading';
import {
  blogPosts,
  getBlogPost,
  type BlogBlock,
  type BlogPost,
} from '@/components/portfolio/blog-data';
import { site, siteUrl } from '@/lib/site';

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const post = getBlogPost((await params).slug);
  if (!post) return {};
  const path = `/blogs/${post.slug}`;
  return {
    title: { absolute: post.seoTitle },
    description: post.description,
    keywords: post.keywords,
    authors: [{ name: site.name, url: siteUrl() }],
    alternates: { canonical: path },
    openGraph: {
      type: 'article',
      url: path,
      title: post.seoTitle,
      description: post.description,
      publishedTime: post.published,
      authors: [site.name],
      images: [post.image],
    },
    twitter: {
      title: post.seoTitle,
      description: post.description,
      images: [post.image],
    },
  };
}

/** Renders **bold** and `code` inside a plain string. */
function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`'))
      return <code key={i}>{part.slice(1, -1)}</code>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function Block({ block }: { block: BlogBlock }) {
  switch (block.type) {
    case 'p':
      return <p>{inline(block.text)}</p>;
    case 'ul':
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>{inline(item)}</li>
          ))}
        </ul>
      );
    case 'ol':
      return (
        <ol>
          {block.items.map((item) => (
            <li key={item}>{inline(item)}</li>
          ))}
        </ol>
      );
    case 'code':
      return (
        <pre>
          <code>{block.code}</code>
        </pre>
      );
  }
}

function structuredData(post: BlogPost) {
  const url = siteUrl();
  const pageUrl = `${url}/blogs/${post.slug}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${pageUrl}#article`,
        headline: post.seoTitle,
        description: post.description,
        url: pageUrl,
        image: `${url}${post.image}`,
        datePublished: post.published,
        dateModified: post.published,
        inLanguage: 'en',
        keywords: post.keywords.join(', '),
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
      {
        '@type': 'FAQPage',
        mainEntity: post.faqs.map(({ q, a }) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
    ],
  };
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export default async function BlogPostPage({ params }: Params) {
  const post = getBlogPost((await params).slug);
  if (!post) notFound();
  const others = blogPosts.filter((p) => p.slug !== post.slug);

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
            <Eyebrow>{post.category}</Eyebrow>
            <h1>{post.seoTitle.replace(/ — Rajiul Rayhan$/, '')}</h1>
            <p className="blog-byline">
              By <Link href="/">Rajiul Rayhan</Link> ·{' '}
              <time dateTime={post.published}>
                {dateFormat.format(new Date(post.published))}
              </time>
            </p>
            <p className="seo-lead">{post.lead}</p>
          </header>

          {post.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.blocks.map((block, i) => (
                <Block key={i} block={block} />
              ))}
            </section>
          ))}

          <section>
            <h2>Frequently asked questions</h2>
            <div className="seo-faq">
              {post.faqs.map(({ q, a }) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="seo-cta">
            <h2>
              Work with <span className="lime">Rajiul Rayhan</span>
            </h2>
            <p>{post.cta}</p>
            <div className="seo-actions">
              <Link href={post.ctaHref ?? '/contact'} className="portfolio-button button-primary">
                Start a conversation <ArrowUpRight size={16} />
              </Link>
              <Link href="/#projects" className="portfolio-button button-secondary">
                See my work
              </Link>
            </div>
          </section>

          <section>
            <h2>More articles</h2>
            <ul>
              {others.map((p) => (
                <li key={p.slug}>
                  <Link href={`/blogs/${p.slug}`}>{p.seoTitle}</Link>
                </li>
              ))}
            </ul>
          </section>
        </article>
      </main>
    </PortfolioShell>
  );
}
