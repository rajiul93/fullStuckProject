/**
 * Static blog articles. Each post renders as its own page at /blogs/[slug]
 * (see src/app/blogs/[slug]/page.tsx) and as a card on the home page and /blogs.
 *
 * Inline text supports **bold** and `code`.
 */

export type BlogBlock =
  | { type: 'p'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'code'; code: string };

export type BlogSection = { heading: string; blocks: BlogBlock[] };

export type BlogPost = {
  id: number;
  slug: string;
  /** Short title shown on the card. */
  title: string;
  /** Full title used for the page <h1>, <title> and Open Graph. */
  seoTitle: string;
  /** Card text and meta description. */
  description: string;
  category: string;
  image: string;
  published: string;
  keywords: string[];
  lead: string;
  sections: BlogSection[];
  faqs: { q: string; a: string }[];
  cta: string;
  /** Where the primary CTA button goes. Defaults to /contact. */
  ctaHref?: string;
};

export const blogPosts: BlogPost[] = [
  {
    id: 1,
    slug: 'web-security-nextjs-wordpress',
    title: 'Web Security',
    seoTitle:
      'Web Security for Next.js and WordPress Websites — Rajiul Rayhan',
    description:
      'How I protect Next.js apps and WordPress sites: secrets, auth, input validation, headers, updates and backups.',
    category: 'SECURITY',
    image: '/images/blog/security.png',
    published: '2026-12-13',
    keywords: [
      'Rajiul Rayhan',
      'Rajiul Islam Rayhan',
      'web security',
      'Next.js security best practices',
      'WordPress security',
      'secure website development',
      'website security Bangladesh',
    ],
    lead: "I'm Rajiul Rayhan, a full-stack developer who has built websites since 2017, first on WordPress and now mostly with Next.js. A fast, beautiful website is worth nothing once it is hacked. This article explains the security checklist I use on every project, both for custom Next.js applications and for WordPress sites.",
    sections: [
      {
        heading: 'Why security comes first',
        blocks: [
          {
            type: 'p',
            text: 'Most attacks are not aimed at you personally. Bots scan millions of sites for an old plugin, a weak admin password or an exposed API key, and they break into whatever is easiest. My goal as a developer is simple: make your site a hard target, so automated attacks fail and real customer data stays safe.',
          },
          {
            type: 'p',
            text: 'Security is not a plugin you install at the end. It starts with how the code is written, how secrets are stored and how the server is configured.',
          },
        ],
      },
      {
        heading: 'How I secure a Next.js application',
        blocks: [
          {
            type: 'ul',
            items: [
              '**Keep secrets on the server.** Database URLs, payment keys and API tokens live only in server-side environment variables. Anything prefixed with `NEXT_PUBLIC_` ends up in the browser, so I never put a secret there.',
              '**Validate every input.** Forms, API routes and Server Actions are validated on the server with Zod, even when the browser already checked them. The client can always be bypassed.',
              '**Safe database access.** I use Prisma, which sends parameterised queries, so user input cannot turn into SQL injection.',
              '**Secure sessions.** Login sessions are stored in `httpOnly`, `secure`, `sameSite` cookies, so JavaScript on the page cannot read them. Passwords are hashed, never stored as plain text.',
              '**Rate limiting.** Login and contact endpoints count attempts and lock out repeated failures. My own portfolio admin panel records every login attempt for exactly this reason.',
              '**Check permissions on the server.** In role-based dashboards — user, agency and admin — every request checks the role on the server, not just by hiding buttons in the UI.',
              '**Avoid raw HTML.** React escapes output by default. I only use `dangerouslySetInnerHTML` for trusted content such as JSON-LD, and escape it first.',
            ],
          },
          {
            type: 'p',
            text: 'I also add security headers in `next.config.ts`, so browsers refuse to load the site inside a hostile frame or guess content types:',
          },
          {
            type: 'code',
            code: `async headers() {
  return [{
    source: '/(.*)',
    headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
    ],
  }];
}`,
          },
          {
            type: 'p',
            text: 'For payments, I verify every transaction on the server. On the Momenzi jewellery store, a Razorpay payment is only marked as paid after its HMAC signature is checked and the webhook confirms it, never because the browser said so.',
          },
        ],
      },
      {
        heading: 'How I secure a WordPress website',
        blocks: [
          {
            type: 'p',
            text: 'WordPress powers a huge share of the web, which also makes it the most attacked platform. Nearly all WordPress hacks come from outdated plugins, nulled themes or weak logins. My WordPress security routine:',
          },
          {
            type: 'ol',
            items: [
              '**Update everything.** WordPress core, themes and plugins stay current, and unused plugins are deleted, not just deactivated.',
              '**Only trusted plugins and themes.** No nulled or pirated themes. They often ship with hidden backdoors.',
              '**Strong logins.** Unique admin usernames, strong passwords, two-factor authentication and a limit on login attempts.',
              '**Harden `wp-config.php`.** Fresh security keys, correct file permissions and `DISALLOW_FILE_EDIT` so nobody can edit PHP from the dashboard.',
              '**Disable what you do not use.** XML-RPC is turned off unless an app needs it, and directory browsing is blocked.',
              '**Firewall and HTTPS.** A web application firewall such as Cloudflare or Wordfence, plus an SSL certificate on every page.',
              '**Automatic off-site backups.** Daily backups stored outside the server, so a broken site can be restored in minutes.',
            ],
          },
        ],
      },
      {
        heading: 'Security habits that apply to every project',
        blocks: [
          {
            type: 'ul',
            items: [
              'Run dependency audits and update packages regularly.',
              'Use separate keys for development and production, and rotate a key immediately if it leaks.',
              'Give team members and admin users only the access they need.',
              'Log important actions so problems can be traced.',
              'Test backups by actually restoring them.',
            ],
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'Is Next.js more secure than WordPress?',
        a: 'A custom Next.js app has a smaller attack surface because it has no public plugin ecosystem or default admin URL. But security depends on the code: a carefully maintained WordPress site is safer than a careless custom app. Rajiul Rayhan secures both.',
      },
      {
        q: 'Can Rajiul Rayhan fix a hacked WordPress site?',
        a: 'Yes. Rajiul Rayhan can clean malware, remove backdoors, update and harden the site, restore from backup where possible, and set up monitoring so it does not happen again.',
      },
      {
        q: 'What is the single most important security step?',
        a: 'Keeping software updated and secrets private. Most real-world breaches come from an outdated plugin or a leaked key, not from advanced attacks.',
      },
    ],
    cta: 'If you want a website that is secure from the first line of code — or you need an existing Next.js or WordPress site audited and hardened — Rajiul Rayhan can help.',
  },
  {
    id: 2,
    slug: 'website-performance-optimization-nextjs-wordpress',
    title: 'Performance Optimization',
    seoTitle:
      'Website Performance Optimization in Next.js and WordPress — Rajiul Rayhan',
    description:
      'How I make websites fast: Core Web Vitals, Next.js rendering, images, fonts and scripts, and WordPress caching and CDN.',
    category: 'PERFORMANCE',
    image: '/images/blog/performance-optimization.png',
    published: '2026-12-13',
    keywords: [
      'Rajiul Rayhan',
      'Rajiul Islam Rayhan',
      'website performance optimization',
      'Next.js performance optimization',
      'WordPress speed optimization',
      'Core Web Vitals',
      'page speed optimization',
    ],
    lead: "I'm Rajiul Rayhan, a web developer who cares about speed as much as design. A slow page loses visitors before they read a word, and Google uses page experience as a ranking signal. Here is how I optimise performance in Next.js applications and WordPress websites, step by step.",
    sections: [
      {
        heading: 'Measure first: Core Web Vitals',
        blocks: [
          {
            type: 'p',
            text: 'I never guess about performance. Before changing anything, I measure with PageSpeed Insights, Lighthouse and real-user data from Google Search Console. I focus on the three Core Web Vitals:',
          },
          {
            type: 'ul',
            items: [
              '**LCP (Largest Contentful Paint):** how fast the main content appears. Target: under 2.5 seconds.',
              '**INP (Interaction to Next Paint):** how quickly the page responds to a tap or click. Target: under 200 milliseconds.',
              '**CLS (Cumulative Layout Shift):** how much the layout jumps while loading. Target: under 0.1.',
            ],
          },
          {
            type: 'p',
            text: 'Measuring first shows where the real problem is — usually a huge hero image, too much JavaScript or a slow server — so the work goes where it matters.',
          },
        ],
      },
      {
        heading: 'How I optimise a Next.js page',
        blocks: [
          {
            type: 'ol',
            items: [
              '**Choose the right rendering.** Pages that rarely change are pre-rendered as static HTML. Content that changes sometimes uses incremental revalidation, and only truly personal pages render on every request.',
              '**Use Server Components by default.** Data fetching and heavy logic stay on the server, so less JavaScript is sent to the browser. Only interactive parts — menus, forms, sliders — become Client Components.',
              '**Optimise images with `next/image`.** Images are resized for each screen, served as WebP or AVIF, and lazy-loaded below the fold. The hero image gets `priority` so it loads first and improves LCP.',
              '**Load fonts with `next/font`.** Fonts are self-hosted with `display: swap`, which removes an extra network request and prevents text from jumping.',
              '**Split heavy code.** Maps, charts and editors are loaded with `dynamic()` only when they are needed.',
              '**Control third-party scripts.** Analytics and chat widgets use `next/script` with `afterInteractive` or `lazyOnload`, so they never block the first paint.',
              '**Cache data.** API responses are cached and revalidated on a schedule instead of being fetched on every visit.',
            ],
          },
          {
            type: 'code',
            code: `import Image from 'next/image';

<Image
  src="/images/hero.jpg"
  alt="Rose gold ring on a stand"
  width={1200}
  height={630}
  priority
  sizes="(min-width: 1024px) 50vw, 100vw"
/>`,
          },
          {
            type: 'p',
            text: 'On the Dream Tourism websites I build for a UK company, these techniques keep tour listings fast even with many photos, filters and a currency selector on the same page.',
          },
        ],
      },
      {
        heading: 'How I speed up a WordPress website',
        blocks: [
          {
            type: 'p',
            text: 'WordPress builds pages with PHP and database queries on every visit, so most speed gains come from caching and doing less work:',
          },
          {
            type: 'ol',
            items: [
              '**Page caching.** A caching plugin such as WP Rocket, LiteSpeed Cache or W3 Total Cache serves ready-made HTML instead of rebuilding each page.',
              '**Compress and convert images.** Images are resized, compressed and served as WebP, with lazy loading for everything below the fold.',
              '**Use a CDN.** Cloudflare or another CDN delivers files from a server close to each visitor.',
              '**Lightweight theme, fewer plugins.** A clean theme and a short plugin list remove unused CSS and JavaScript.',
              '**Defer and minify scripts.** Non-critical JavaScript is deferred and CSS is minified so the page can render sooner.',
              '**Clean the database.** Old revisions, spam comments and expired transients are removed.',
              '**Modern hosting.** A current PHP version, object caching with Redis where available, and good hosting make every request faster.',
            ],
          },
        ],
      },
      {
        heading: 'Performance mistakes I see most often',
        blocks: [
          {
            type: 'ul',
            items: [
              'Uploading 4 MB photos straight from a camera or phone.',
              'Loading a heavy slider or animation library for one small effect.',
              'Installing several plugins that do the same job.',
              'Adding many tracking scripts directly in the page head.',
              'Images and embeds without a fixed size, which causes layout shift.',
            ],
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'How fast should a website load?',
        a: 'Aim for the main content to appear within 2.5 seconds on a mid-range phone, with no visible layout jumps. Passing all three Core Web Vitals is a good benchmark.',
      },
      {
        q: 'Can Rajiul Rayhan speed up my existing website?',
        a: 'Yes. Rajiul Rayhan audits existing Next.js, React and WordPress sites, fixes the biggest bottlenecks first, and shows the before-and-after PageSpeed results.',
      },
      {
        q: 'Does website speed affect SEO?',
        a: 'Yes. Page experience, including Core Web Vitals, is part of how Google ranks pages, and faster sites also keep more visitors and convert better.',
      },
    ],
    cta: 'Want a website that loads fast on every phone? Rajiul Rayhan can build a new high-performance Next.js site or speed up your current WordPress site.',
  },
  {
    id: 3,
    slug: 'seo-google-tag-manager-setup-custom-website',
    title: 'SEO & GTM Setup',
    seoTitle:
      'SEO and Google Tag Manager Setup for Custom Websites — Rajiul Rayhan',
    description:
      'How I set up technical SEO and Google Tag Manager in custom Next.js websites and in WordPress, with GA4 events.',
    category: 'SEO & ANALYTICS',
    image: '/images/blog/seo-gtm.png',
    published: '2026-12-13',
    keywords: [
      'Rajiul Rayhan',
      'Rajiul Islam Rayhan',
      'SEO setup',
      'Google Tag Manager setup',
      'GTM setup Next.js',
      'technical SEO for custom website',
      'WordPress SEO setup',
    ],
    lead: "I'm Rajiul Rayhan, and on every website I build, SEO and tracking are planned from the start, not added later. Good technical SEO helps Google find and understand your pages, and a clean Google Tag Manager setup tells you what visitors actually do. Here is how I set up both on custom Next.js websites and on WordPress.",
    sections: [
      {
        heading: 'Technical SEO in a custom Next.js website',
        blocks: [
          {
            type: 'p',
            text: 'A custom website has no SEO plugin, so everything must be built in. Next.js makes this clean with its Metadata API and special files. On each project I set up:',
          },
          {
            type: 'ul',
            items: [
              '**Unique titles and descriptions** for every page, written around one main keyword, with a canonical URL to avoid duplicate content.',
              '**Open Graph and Twitter tags,** so shared links show the right title, description and image.',
              '**`sitemap.ts` and `robots.ts`,** which generate an XML sitemap and robots rules automatically.',
              '**Structured data (JSON-LD)** for the person or business, articles, products and FAQs, so search engines and AI assistants understand the page.',
              '**Server-rendered HTML,** so content is visible to crawlers without waiting for JavaScript.',
              '**Semantic markup:** one `h1` per page, a logical heading order, descriptive alt text and readable URLs.',
            ],
          },
          {
            type: 'code',
            code: `export const metadata: Metadata = {
  title: 'Gold Rings for Women',
  description: 'Hand-finished gold rings with free shipping across India.',
  alternates: { canonical: '/collections/gold-rings' },
};`,
          },
          {
            type: 'p',
            text: 'This portfolio itself follows the same setup: each page has its own metadata, a generated sitemap, and Person, Article and FAQ structured data that describe Rajiul Rayhan.',
          },
        ],
      },
      {
        heading: 'Google Tag Manager setup in Next.js',
        blocks: [
          {
            type: 'p',
            text: 'Google Tag Manager (GTM) lets marketing teams add GA4, Meta Pixel and other tags without asking a developer to change code each time. In Next.js, I load the GTM container once in the root layout with `next/script`, so it does not block rendering:',
          },
          {
            type: 'code',
            code: `<Script id="gtm" strategy="afterInteractive">
  {\`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
  new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
  j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;
  j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;
  f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','\${GTM_ID}');\`}
</Script>`,
          },
          {
            type: 'p',
            text: 'Next.js changes pages without a full reload, so I push a `page_view` event on every route change. For online stores, I also push e-commerce events to the `dataLayer`: `view_item`, `add_to_cart`, `begin_checkout` and `purchase`, with product IDs, prices and order value.',
          },
          {
            type: 'p',
            text: 'On the Momenzi jewellery store, the GTM container ID is managed from the admin panel, so the client can change tracking without a new deployment. The `purchase` event only fires after the payment is verified on the server, which keeps revenue reports accurate.',
          },
        ],
      },
      {
        heading: 'SEO and GTM setup in WordPress',
        blocks: [
          {
            type: 'ol',
            items: [
              '**Install one SEO plugin** — Yoast SEO or Rank Math — to manage titles, meta descriptions, canonicals, the XML sitemap and schema.',
              '**Set clean permalinks** such as `/%postname%/` before publishing content.',
              '**Optimise each page** with a focus keyword, a clear heading structure, internal links and image alt text.',
              '**Add GTM** with Site Kit by Google or GTM4WP, or by placing the container snippet in the theme header and body.',
              '**Track WooCommerce events.** GTM4WP can push product views, add-to-cart and purchases to the `dataLayer` for GA4 and ad platforms.',
              '**Respect consent.** Where required, I configure Google Consent Mode so tags respect cookie choices.',
            ],
          },
        ],
      },
      {
        heading: 'Connect Search Console and test everything',
        blocks: [
          {
            type: 'ul',
            items: [
              'Verify the domain in Google Search Console and submit the sitemap.',
              'Check that new pages are indexed with the URL Inspection tool.',
              'Use GTM Preview mode and GA4 DebugView to confirm every event fires once with the right data.',
              'Test structured data with Google’s Rich Results Test.',
            ],
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'Do I need Google Tag Manager if I already use GA4?',
        a: 'Not strictly, but GTM makes it much easier to add events, ad pixels and conversion tracking later without changing website code.',
      },
      {
        q: 'Can Rajiul Rayhan set up SEO and GTM on my custom website?',
        a: 'Yes. Rajiul Rayhan sets up technical SEO, structured data, Search Console, GA4 and Google Tag Manager with e-commerce events on custom Next.js and React websites as well as WordPress and WooCommerce.',
      },
      {
        q: 'Is a custom Next.js website good for SEO?',
        a: 'Yes, when it is built correctly. Server rendering, fast pages, clean metadata and structured data give a custom Next.js site an excellent SEO foundation.',
      },
    ],
    cta: 'Need your website to rank and to measure every lead or sale? Rajiul Rayhan can set up technical SEO and Google Tag Manager on your custom or WordPress site.',
  },
  {
    id: 4,
    slug: 'multi-tenant-saas-with-nextjs',
    title: 'Multi-Tenant SaaS',
    seoTitle: 'Multi-Tenant SaaS with Next.js: Complete Guide | Rajiul Rayhan',
    description:
      'How to build a multi-tenant SaaS with Next.js: tenant identification, data isolation, auth, roles, billing and security, explained by Rajiul Rayhan.',
    category: 'SAAS',
    image: '/images/blog/nextjs.png',
    published: '2026-12-20',
    keywords: [
      'multi-tenant SaaS',
      'multi-tenant SaaS with Next.js',
      'Rajiul Rayhan',
      'Rajiul Islam Rayhan',
      'Next.js SaaS architecture',
      'multi-tenant architecture Next.js',
      'SaaS tenant isolation',
      'Next.js multi-tenancy',
    ],
    lead: "I'm Rajiul Rayhan, a full-stack developer who builds web applications with Next.js for clients. A multi-tenant SaaS lets one codebase and one deployment serve many customers, called tenants, while each tenant sees only its own data. This guide covers the decisions I make first: how tenants are identified, how their data is isolated, and how the system stays secure and easy to scale.",
    sections: [
      {
        heading: 'What a multi-tenant SaaS means',
        blocks: [
          {
            type: 'p',
            text: 'A **multi-tenant SaaS** is one application that serves many separate customers. Each customer is a **tenant**: a company, team or workspace with its own users, settings and data. The alternative, a separate deployment for every customer, is simple at first but becomes expensive and slow to maintain once you have dozens of customers.',
          },
          {
            type: 'p',
            text: 'With **Next.js** you can build the whole product in one project: marketing pages, the app dashboard, API routes and background jobs. The hard part is not the UI. It is making sure every request runs in the correct tenant context and that no tenant can ever read another tenant’s data.',
          },
        ],
      },
      {
        heading: 'Identify the tenant on every request',
        blocks: [
          {
            type: 'p',
            text: 'The first decision is how a request says which tenant it belongs to. The three common options are:',
          },
          {
            type: 'ul',
            items: [
              '**Subdomains**, such as `acme.yourapp.com`. Easy for users to understand and easy to route.',
              '**Custom domains**, such as `app.acme.com`, which are useful for business customers who want their own brand. They need domain verification and SSL certificates.',
              '**Path prefixes**, such as `yourapp.com/acme`. The simplest to set up, but it mixes tenant routing into every link.',
            ],
          },
          {
            type: 'p',
            text: 'In the Next.js App Router, middleware is the natural place to read the host, find the tenant and rewrite the request. Keep the lookup cached, because it runs on every request.',
          },
          {
            type: 'code',
            code: "// middleware.ts\nimport { NextResponse, type NextRequest } from 'next/server';\n\nexport function middleware(req: NextRequest) {\n  const host = req.headers.get('host') ?? '';\n  const slug = host.split('.')[0];\n  if (!slug || slug === 'www') return NextResponse.next();\n\n  const url = req.nextUrl.clone();\n  url.pathname = '/_tenants/' + slug + url.pathname;\n  return NextResponse.rewrite(url);\n}",
          },
        ],
      },
      {
        heading: 'Choose a data isolation strategy',
        blocks: [
          {
            type: 'p',
            text: 'Tenant data can be isolated at three levels. Each one trades cost against isolation:',
          },
          {
            type: 'ol',
            items: [
              '**Shared database and shared tables.** Every row has a `tenantId` column. This is the cheapest and easiest to operate, and it is the right choice for most early SaaS products.',
              '**Shared database, one schema per tenant.** Stronger separation, with more migration work because every schema must be upgraded.',
              '**One database per tenant.** The strongest isolation and easiest data export or deletion for a customer, but the highest cost and operational effort.',
            ],
          },
          {
            type: 'p',
            text: 'For most products I start with the shared-table model and add a `tenantId` to every tenant-owned table. I move large or regulated customers to dedicated databases only when they need it.',
          },
        ],
      },
      {
        heading: 'Enforce tenant isolation in code',
        blocks: [
          {
            type: 'p',
            text: 'The most common multi-tenant bug is a query that forgets the tenant filter. Prevent it by deriving the tenant from the authenticated session, never from the URL or the request body, and by putting that filter in one shared helper.',
          },
          {
            type: 'code',
            code: "// The tenant comes from the verified session, not from the client\nconst session = await getSession();\nif (!session) throw new Error('Unauthorized');\n\nconst projects = await db.project.findMany({\n  where: { tenantId: session.tenantId },\n});",
          },
          {
            type: 'p',
            text: 'On PostgreSQL you can add a second safety net with **row-level security**. The database itself then refuses to return rows that do not match the current tenant, even when application code makes a mistake.',
          },
        ],
      },
      {
        heading: 'Authentication, roles and billing',
        blocks: [
          {
            type: 'ul',
            items: [
              'Let a user belong to several tenants, and store the active tenant in the session.',
              'Use roles such as owner, admin and member, and check them on the server for every action.',
              'Link billing to the tenant, not the user. Store the subscription plan on the tenant record and enforce plan limits in the same shared helper.',
              'Send invitations with expiring, single-use tokens, and log every change to members and billing.',
            ],
          },
        ],
      },
      {
        heading: 'Security and testing checklist',
        blocks: [
          {
            type: 'ul',
            items: [
              'Write an automated test that signs in as tenant A and proves that tenant B’s records are never returned.',
              'Rate-limit login, invitation and API routes per tenant and per user.',
              'Keep secrets out of client code and separate them per environment.',
              'Back up each tenant’s data and test a restore before you need one.',
              'Use a monitoring tool so a failing tenant does not go unnoticed.',
            ],
          },
        ],
      },
      {
        heading: 'Where to start',
        blocks: [
          {
            type: 'p',
            text: 'Start with one tenant-aware feature, the tenant model, the shared helper and one isolation test. Those four pieces give you a foundation that can grow into billing, roles and custom domains without rewriting the product. If you are planning a SaaS and want the architecture set up correctly from day one, the next step is to talk through your tenants, data and pricing.',
          },
        ],
      },
    ],
    faqs: [
      {
        q: 'What is a multi-tenant SaaS?',
        a: 'A multi-tenant SaaS is one application and one deployment that serves many customers, called tenants. Each tenant has its own users and data, which are kept separate by the application and the database.',
      },
      {
        q: 'Is Next.js good for a multi-tenant SaaS?',
        a: 'Yes. Next.js handles marketing pages, the dashboard, API routes and middleware in one project. Middleware is especially useful for identifying the tenant from the subdomain or custom domain on each request.',
      },
      {
        q: 'Can Rajiul Rayhan build a multi-tenant SaaS with Next.js?',
        a: 'Yes. Rajiul Rayhan can design the tenancy model, authentication, roles, billing and deployment for a custom Next.js SaaS product.',
      },
    ],
    cta: 'Planning a multi-tenant SaaS? Rajiul Rayhan can design the tenant model, data isolation, authentication and billing for your Next.js product.',
    ctaHref: '/#contact',
  },
];

export function getBlogPost(slug: string) {
  return blogPosts.find((post) => post.slug === slug);
}
