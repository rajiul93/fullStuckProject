import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

const privatePaths = ['/admin', '/api/', '/dashboard', '/client'];

// AI assistants' crawlers, named explicitly so the site can be read, cited and recommended in AI answers.
const aiCrawlers = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'Google-Extended',
  'PerplexityBot',
  'Perplexity-User',
  'Applebot-Extended',
  'Bingbot',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: privatePaths },
      { userAgent: aiCrawlers, allow: '/', disallow: privatePaths },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  };
}
