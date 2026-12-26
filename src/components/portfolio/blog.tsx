import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { listPosts } from '@/lib/server/blogs';
import { ArticleCard } from './article-card';
import { Reveal } from './motion';
import { Eyebrow } from './section-heading';

/** The three newest articles on the home page (owner, 2026-12-26), the rest behind "View all articles"; a database problem leaves the section out, not the page. */
export default async function PortfolioBlog() {
  const posts = await listPosts(3).catch(() => []);
  if (!posts.length) return null;
  return (
    <section
      id="blog"
      className="portfolio-section portfolio-container portfolio-blog-section"
      aria-labelledby="blog-heading"
    >
      <Reveal className="blog-heading-row">
        <div>
          <Eyebrow>Notes from my desk</Eyebrow>
          <h2 id="blog-heading">
            Thoughts on building
            <br />
            <span className="lime">for the web.</span>
          </h2>
        </div>
        <Link href="/blogs" className="portfolio-text-link">
          View all articles <ArrowRight size={15} />
        </Link>
      </Reveal>
      <Reveal group className="articles-grid">
        {posts.map((post) => (
          <div data-reveal-item key={post.slug}>
            <ArticleCard post={post} />
          </div>
        ))}
      </Reveal>
    </section>
  );
}
