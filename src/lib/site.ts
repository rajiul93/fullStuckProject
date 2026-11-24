import type { Metadata } from 'next';
import { resumeData } from '@/app/(common)/resume/resume-data';

/** Production domain; used when NEXT_PUBLIC_SITE_URL is not set on the host. */
export const PRODUCTION_URL = 'https://rajiulrayhan.com';

/** Public origin used for canonical URLs, the sitemap and OG images (set NEXT_PUBLIC_SITE_URL in production). */
export function siteUrl() {
  const env = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '');
  if (env) return env;
  // Prefer the stable production domain over per-deployment preview URLs.
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.NODE_ENV === 'development') return 'http://localhost:3000';
  return PRODUCTION_URL;
}

export const site = {
  name: 'Rajiul Islam Rayhan',
  /** Other names people search for; used as schema.org alternateName. */
  alternateNames: ['Rajiul Rayhan', 'Rajiul Islam'],
  role: 'Full-Stack Developer',
  title: 'Rajiul Islam Rayhan | Full-Stack Developer — React, Next.js & Node.js',
  description:
    'Rajiul Islam Rayhan is a full-stack developer from Bangladesh who starts with your business, then builds fast React and Next.js products backed by Node.js APIs, PostgreSQL and MongoDB.',
  keywords: [
    'Rajiul Islam',
    'Rajiul Rayhan',
    'Full-Stack Developer',
    'Full-Stack Engineer',
    'MERN Stack Developer',
    'React Developer',
    'Next.js Developer',
    'TypeScript Developer',
    'Node.js',
    'Express.js',
    'PostgreSQL',
    'Prisma',
    'MongoDB',
    'Remote Web Developer Bangladesh',
    'Portfolio',
  ],
  sameAs: [resumeData.contact.linkedInUrl, 'https://github.com/rajiul93'],
};

/**
 * Per-page metadata with matching Open Graph / Twitter tags. Without this, child pages
 * inherit the root openGraph block and every shared link previews as the home page.
 */
export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const fullTitle = `${title} | ${site.name}`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      siteName: site.name,
      url: path,
      title: fullTitle,
      description,
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
    },
  };
}
