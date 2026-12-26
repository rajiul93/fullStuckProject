import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/site';
import { PortfolioShell } from '@/components/portfolio/shell';
import { SectionHeading } from '@/components/portfolio/section-heading';
import { listPosts } from '@/lib/server/blogs';
import { ArticleCard } from '@/components/portfolio/article-card';
export const metadata: Metadata = pageMetadata({
  title: 'Writing on React, Next.js & Full-Stack Development',
  description:
    'Development notes by Rajiul Islam Rayhan on front-end performance, Next.js, APIs and state management for full-stack apps.',
  path: '/blogs',
});
// Cached; saving a post in the admin panel refreshes it immediately.
export const revalidate = 300;

export default async function BlogsPage() {
  const posts = await listPosts();
  return (
    <PortfolioShell>
      <main
        id="main-content"
        className="portfolio-container portfolio-articles-page"
      >
        <SectionHeading
          as="h1"
          id="writing-heading"
          eyebrow="Notes from my desk"
          title="Thoughts on building for the web."
        />
        <div className="articles-grid">
          {posts.map((post) => (
            <ArticleCard key={post.slug} post={post} />
          ))}
        </div>
      </main>
    </PortfolioShell>
  );
}
