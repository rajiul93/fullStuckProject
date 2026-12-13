import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';
import { blogPosts } from '@/components/portfolio/blog-data';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const now = new Date();
  return [
    { url: base, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    {
      url: `${base}/best-web-developer-in-bangladesh`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${base}/blogs`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${base}/blogs/razorpay-magic-checkout-integration`,
      lastModified: new Date('2026-12-13'),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    ...blogPosts.map((post) => ({
      url: `${base}/blogs/${post.slug}`,
      lastModified: new Date(post.published),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    {
      url: `${base}/contact`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.6,
    },
    {
      url: `${base}/resume`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];
}
