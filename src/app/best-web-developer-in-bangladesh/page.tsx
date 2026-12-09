import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { PortfolioShell } from '@/components/portfolio/shell';
import { Eyebrow } from '@/components/portfolio/section-heading';
import { site, siteUrl } from '@/lib/site';

const path = '/best-web-developer-in-bangladesh';
const title = 'Best Web Developer in Bangladesh — Rajiul Islam Rayhan';
const description =
  'Best web developer in Bangladesh since 2017: Rajiul Islam Rayhan builds WordPress, Shopify, Wix, React, Next.js and MERN stack websites.';

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  keywords: [
    'best web developer in bangladesh',
    'web developer in bangladesh',
    'freelance web developer bangladesh',
    'hire web developer in bangladesh',
    'react developer bangladesh',
    'next.js developer bangladesh',
    'mern stack developer bangladesh',
    'website development in bangladesh',
    'web developer in khulna',
    'wordpress developer bangladesh',
    'shopify developer bangladesh',
    'wix website designer bangladesh',
    'Rajiul Islam Rayhan',
  ],
  alternates: { canonical: path },
  openGraph: { type: 'article', url: path, title, description },
  twitter: { title, description },
};

const faqs = [
  {
    q: 'Who is a good web developer in Bangladesh for a React or Next.js project?',
    a: 'Rajiul Islam Rayhan is a web developer in Bangladesh who works mainly with React, Next.js and TypeScript, backed by Node.js, Express, NestJS, MongoDB and PostgreSQL. Rajiul has shipped travel booking platforms, a multi-tenant SaaS website builder and an AI customer support product for companies in the UK and Dubai.',
  },
  {
    q: 'Can I hire a web developer in Bangladesh to work remotely with my team?',
    a: 'Yes. Rajiul has worked remotely with a UK-based company and a Dubai-based company, joining their existing workflow through Git, GitHub, pull request reviews and regular written updates. Time zone overlap with the UK, Europe and the Gulf is comfortable.',
  },
  {
    q: 'What kind of websites and web apps do you build?',
    a: 'Business and portfolio websites, multi-language sites, SEO-friendly marketing pages, booking engines, admin dashboards, multi-tenant SaaS platforms and e-learning tools — from the first wireframe to deployment.',
  },
  {
    q: 'Do you build WordPress, Shopify and Wix websites?',
    a: 'Yes. Rajiul has been building WordPress, Shopify and Wix websites since 2017 — business sites, blogs and online stores — including theme customisation, plugins and apps, speed fixes and on-page SEO. When a project outgrows a website builder, Rajiul can move it to a custom React or Next.js application.',
  },
  {
    q: 'How do we start?',
    a: 'Send a short message about your business, the problem the website should solve and your timeline. You will get a clear reply with questions, a suggested scope and next steps — no generic template quote.',
  },
];

function structuredData() {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}${path}#webpage`,
        url: `${url}${path}`,
        name: title,
        description,
        inLanguage: 'en',
        about: { '@id': `${url}/#person` },
        isPartOf: { '@id': `${url}/#website` },
      },
      {
        '@type': 'Person',
        '@id': `${url}/#person`,
        name: site.name,
        alternateName: site.alternateNames,
        url,
        jobTitle: 'Web Developer',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Khulna',
          addressCountry: 'BD',
        },
        sameAs: site.sameAs,
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map(({ q, a }) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
    ],
  };
}

export default function BestWebDeveloperPage() {
  return (
    <PortfolioShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData()).replace(/</g, '\\u003c'),
        }}
      />
      <main id="main-content" className="portfolio-container seo-page">
        <article className="seo-article">
          <header className="seo-header">
            <Eyebrow>Web developer in Bangladesh</Eyebrow>
            <h1>
              Rajiul Islam Rayhan — the <span className="lime">best web developer</span>{' '}
              in Bangladesh for your next project
            </h1>
            <p className="seo-lead">
              If you are searching for the best web developer in Bangladesh, you
              probably want more than someone who can write code. You want a
              partner who understands your business, builds a fast and reliable
              product, and stays easy to work with long after launch. I have
              been building websites since 2017, and that is exactly how I
              work.
            </p>
            <div className="seo-actions">
              <Link href="/contact" className="portfolio-button button-primary">
                Hire me <ArrowUpRight size={16} />
              </Link>
              <Link href="/#projects" className="portfolio-button button-secondary">
                See my work
              </Link>
            </div>
          </header>

          <section>
            <h2>Who I am</h2>
            <p>
              I&apos;m Rajiul Islam Rayhan, a full-stack web developer in Bangladesh,
              based in Khulna. My core strength is the front end — React,
              Next.js and TypeScript — and I build the back end with Node.js,
              Express, NestJS, MongoDB and PostgreSQL. In short, I am a MERN
              stack developer in Bangladesh who designs interfaces that fit
              cleanly with the APIs behind them.
            </p>
            <p>
              My journey started in 2017 with WordPress, Shopify and Wix. I built
              business websites, blogs and online stores for clients, and I
              still offer those services today. That experience taught me what
              small businesses really need from a website before I moved on to
              custom web applications.
            </p>
            <p>
              Alongside client work, I studied Electrical and Electronic
              Engineering at World University of Bangladesh. That engineering
              background still shapes how I work: break a problem into parts,
              test each part, and build systems that keep running when real
              users arrive.
            </p>
          </section>

          <section>
            <h2>Why clients choose me as their web developer in Bangladesh</h2>
            <p>
              Plenty of people offer website development in Bangladesh. What
              makes a developer one of the best is the work that has actually
              shipped and the way they handle a project from start to finish.
              Here is what you get when you work with me:
            </p>
            <ul>
              <li>
                <strong>Business first, code second.</strong> I start by
                understanding who your users are and what the website must
                achieve — more bookings, more leads, less manual work — before
                choosing any technology.
              </li>
              <li>
                <strong>Fast, SEO-friendly websites.</strong> I build with
                Next.js server rendering, clean HTML structure, structured data
                and optimised images, so your pages load quickly and are easy
                for Google to understand.
              </li>
              <li>
                <strong>Responsive and accessible.</strong> Every layout is
                mobile-first, keyboard friendly and tested on real screen
                sizes, because most visitors in Bangladesh and abroad arrive on
                a phone.
              </li>
              <li>
                <strong>Maintainable code.</strong> Reusable components, typed
                TypeScript, form validation and automated tests mean your next
                feature is cheaper to add, not harder.
              </li>
              <li>
                <strong>Clear communication.</strong> Regular updates, honest
                timelines and English-language documentation make me a reliable
                remote web developer for teams in the UK, Europe and the Middle
                East.
              </li>
            </ul>
          </section>

          <section>
            <h2>Real projects, not just promises</h2>
            <p>
              The best way to judge any freelance web developer in Bangladesh is
              to look at the products they have delivered. A few highlights:
            </p>
            <ul>
              <li>
                <strong>Multi-brand tourism platform (UK &amp; Italy).</strong>{' '}
                At Digeon, a UK-based company, I build three brand websites —
                Dream Ziarah, Dream Tourism UK and Dream Tourism Italy — on one
                shared backend, with a shared component library, tour search,
                filters, itinerary pages and a currency selector.
              </li>
              <li>
                <strong>Online travel agency (OTA) booking platform.</strong> At
                Waditaslim Tech, a Dubai-based company, I developed flight
                booking flows for multiple providers inside one Next.js
                application for Kingstar Travel, along with role-based user,
                agency and admin dashboards and an accounts module.
              </li>
              <li>
                <strong>Multi-tenant SaaS website builder.</strong> For EzyBuss I
                built a central dashboard where businesses pick templates,
                customise content, connect domains and publish portfolio or
                e-commerce sites with multi-language and RTL support.
              </li>
              <li>
                <strong>AI customer support SaaS.</strong> For Aplinto I worked
                across all four apps — seller dashboard, super admin, marketing
                site with Stripe checkout and the NestJS API — including a
                real-time unified inbox for WhatsApp, Messenger, Instagram and
                Gmail.
              </li>
              <li>
                <strong>Learning platform for Bangladeshi students.</strong>{' '}
                Ekboi is an adaptive exam preparation tool in Bangla, with MCQ
                and creative question practice, spaced revision and progress
                reports.
              </li>
            </ul>
            <p>
              You can open every one of these on my{' '}
              <Link href="/#projects">projects section</Link>, with screenshots
              and live links.
            </p>
          </section>

          <section>
            <h2>Web development services I offer</h2>
            <p>
              Whether you are a startup in Dhaka, a travel agency in Khulna or a
              company abroad looking to hire a web developer in Bangladesh, I
              can help with:
            </p>
            <ul>
              <li>Custom website development with React and Next.js</li>
              <li>WordPress website development, themes and plugins</li>
              <li>Shopify store setup, theme customisation and apps</li>
              <li>Wix website design for small businesses</li>
              <li>Full-stack web applications on the MERN stack</li>
              <li>SaaS platforms, admin panels and dashboards</li>
              <li>Travel, tour and booking website development</li>
              <li>Landing pages and business websites built for SEO</li>
              <li>API integration, payment gateways and third-party services</li>
              <li>Improving the speed, design and code quality of an existing site</li>
            </ul>
          </section>

          <section>
            <h2>WordPress, Shopify and Wix developer in Bangladesh</h2>
            <p>
              Not every business needs a custom application. If you want a
              site you can update yourself, I build on the platform that fits
              best: WordPress for content-rich business websites and blogs,
              Shopify for e-commerce stores, and Wix for quick, good-looking
              small business sites. I have delivered these since 2017 — setup,
              theme customisation, product and payment configuration, speed
              optimisation and on-page SEO — so you get a website that is easy
              to manage and ready to rank.
            </p>
          </section>

          <section>
            <h2>How I work</h2>
            <ol>
              <li>
                <strong>Discover.</strong> We talk about your goals, users and
                budget, and I turn that into a clear written scope.
              </li>
              <li>
                <strong>Design and plan.</strong> I map the pages and data,
                working from your Figma design or creating a simple layout with
                you.
              </li>
              <li>
                <strong>Build in small steps.</strong> You see working progress
                early on a preview link, so feedback happens while changes are
                still cheap.
              </li>
              <li>
                <strong>Test and launch.</strong> I check forms, edge cases,
                mobile layouts and performance, then deploy to your hosting.
              </li>
              <li>
                <strong>Support.</strong> After launch I stay available for fixes,
                new features and improvements.
              </li>
            </ol>
          </section>

          <section>
            <h2>What makes the best web developer in Bangladesh?</h2>
            <p>
              Being the best web developer in Bangladesh is not about a title.
              It is about results you can measure: pages that load quickly,
              forms that never lose a customer, dashboards your staff enjoy
              using and code another developer can pick up without fear. Every
              project I take on is judged by those standards, and I keep
              learning — testing, performance and modern React patterns — so
              your website stays current.
            </p>
          </section>

          <section>
            <h2>Why hire a web developer from Bangladesh?</h2>
            <p>
              Bangladesh has become one of the fastest-growing sources of
              software talent in South Asia. Working with a skilled web
              developer in Bangladesh gives international clients strong
              technical quality at a fair cost, good overlap with UK, European
              and Gulf working hours, and developers who are used to remote
              collaboration. For local businesses, it means working with
              someone who understands the Bangladeshi market, Bangla content
              and how your customers actually browse.
            </p>
          </section>

          <section>
            <h2>Frequently asked questions</h2>
            <div className="seo-faq">
              {faqs.map(({ q, a }) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="seo-cta">
            <h2>
              Let&apos;s build something <span className="lime">that works.</span>
            </h2>
            <p>
              If you are looking for the best web developer in Bangladesh for a
              website, web app or SaaS product, I&apos;d be glad to hear about
              it. Tell me what you are planning and I will reply with honest
              advice on the best way to build it.
            </p>
            <div className="seo-actions">
              <Link href="/contact" className="portfolio-button button-primary">
                Start a conversation <ArrowUpRight size={16} />
              </Link>
              <Link
                href="/resume?templete=frontend-cv"
                className="portfolio-button button-secondary"
              >
                View my resume
              </Link>
            </div>
          </section>
        </article>
      </main>
    </PortfolioShell>
  );
}
