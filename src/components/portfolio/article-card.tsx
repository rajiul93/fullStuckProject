import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { BlogPost } from './blog-data';

export function ArticleCard({ post }: { post: BlogPost }) {
  const href = `/blogs/${post.slug}`;
  return (
    <article className="article-card">
      <div className="article-image">
        <Image
          src={post.image}
          alt=""
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
        />
      </div>
      <div className="article-copy">
        <p className="article-category">{post.category}</p>
        <h3>
          <Link href={href} className="article-title-link">
            {post.title}
          </Link>
        </h3>
        <p>{post.description}</p>
        <Link
          href={href}
          className="project-circle-link"
          aria-label={`Read article: ${post.title}`}
        >
          <ArrowRight size={17} />
        </Link>
      </div>
    </article>
  );
}
