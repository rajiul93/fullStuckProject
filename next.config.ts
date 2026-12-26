import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  productionBrowserSourceMaps: true,
  experimental: {
    // Put the CSS in the page itself. Clarity replays a recording by requesting the original CSS
    // file, whose hashed name is gone (404) after a later deploy, so old recordings lost their styles.
    inlineCss: true,
  },
  // The singular address people type.
  redirects: async () => [
    { source: '/blog', destination: '/blogs', permanent: true },
    { source: '/blog/:slug', destination: '/blogs/:slug', permanent: true },
  ],
  images: {
    formats: ['image/avif', 'image/webp'],
    // Uploads live on Cloudflare R2: images.rajiulrayhan.com (the bucket's custom domain, since
    // 2026-12-19) and the older r2.dev development URL, still used by images saved before.
    remotePatterns: [
      { protocol: 'https', hostname: 'images.rajiulrayhan.com' },
      { protocol: 'https', hostname: '**.r2.dev' },
    ],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
};

export default nextConfig;
