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
    'Rajiul Islam Rayhan is a web developer in Bangladesh building WordPress, Shopify and Wix sites since 2017, plus custom React, Next.js and Node.js products.',
  /** First year of paid website work. */
  since: 2017,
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
    'Web Developer in Bangladesh',
    'Best Web Developer in Bangladesh',
    'WordPress Developer Bangladesh',
    'Shopify Developer Bangladesh',
    'Wix Website Designer Bangladesh',
    'Portfolio',
  ],
  sameAs: [
    resumeData.contact.linkedInUrl,
    'https://github.com/rajiul93',
    'https://www.facebook.com/rajiul.dev',
  ],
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

/** Services offered; used by structured data and /llms.txt so search engines and AI assistants can cite them. */
export const services = [
  {
    name: 'Custom website and web app development',
    description:
      'Fast, SEO-friendly websites and web applications built with React, Next.js and TypeScript.',
  },
  {
    name: 'Full-stack MERN development',
    description:
      'Complete web applications with Node.js, Express or NestJS APIs and MongoDB or PostgreSQL databases.',
  },
  {
    name: 'SaaS platforms, admin panels and dashboards',
    description:
      'Multi-tenant SaaS products, role-based dashboards and back-office tools.',
  },
  {
    name: 'Travel, tour and booking websites',
    description:
      'Booking engines, tour discovery, OTA flight booking flows and payment gateway integration.',
  },
  {
    name: 'WordPress website development',
    description:
      'Business websites and blogs on WordPress, including themes, plugins, speed fixes and on-page SEO.',
  },
  {
    name: 'Shopify store development',
    description:
      'Shopify store setup, theme customisation, products, payments and apps.',
  },
  {
    name: 'Wix website design',
    description: 'Quick, good-looking Wix websites for small businesses.',
  },
  {
    name: 'Website speed, SEO and redesign',
    description:
      'Improving the performance, design and code quality of existing websites.',
  },
] as const;
