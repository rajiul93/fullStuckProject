import type { Metadata } from 'next';
import { Barlow, Manrope } from 'next/font/google';
import './globals.css';
import './portfolio.css';
import './admin.css';
import { Toaster } from 'sonner';
import Providers from '@/provider/providers';
import { GtmNoscript } from '@/components/common-component/gtm-noscript';
import { UNTRACKED_PATHS } from '@/lib/analytics';
import { site, siteUrl } from '@/lib/site';

// Google Tag Manager container (public ID, safe in the browser). Clarity and GA4 run through it.
// It loads on public pages only: the head script skips UNTRACKED_PATHS.
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || 'GTM-5BLTDNW9';

const manrope = Manrope({
  variable: '--font-manrope',
  subsets: ['latin'],
  display: 'swap',
});

const barlow = Barlow({
  variable: '--font-barlow',
  subsets: ['latin'],
  weight: ['400', '700'], // or specify the weights you need
});

// OG/Twitter images come from app/opengraph-image.tsx.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: site.title,
    template: '%s | Rajiul Islam Rayhan',
  },
  description: site.description,
  keywords: site.keywords,
  authors: [{ name: site.name, url: siteUrl() }],
  creator: site.name,
  applicationName: site.name,
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
  verification: {
    // Search Console "HTML tag" token (public meta value, not a secret).
    google:
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
      '37Aiqte_Jp39PF4zAGdqhlkHUsnElON4eKKu-_sIzpI',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    siteName: site.name,
    title: site.title,
    description: site.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: site.title,
    description: site.description,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {GTM_ID && (
          <script
            dangerouslySetInnerHTML={{
              __html: `if(!${UNTRACKED_PATHS}.test(location.pathname))(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id=${GTM_ID}'+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');`,
            }}
          />
        )}
      </head>
      <body className={`${barlow.variable} ${manrope.variable} font-primary`}>
        {GTM_ID && <GtmNoscript id={GTM_ID} />}
        <Providers>{children}</Providers>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
