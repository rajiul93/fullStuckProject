import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { PortfolioShell } from '@/components/portfolio/shell';
import { Eyebrow } from '@/components/portfolio/section-heading';
import { site, siteUrl } from '@/lib/site';

const path = '/blogs/razorpay-magic-checkout-integration';
const title =
  'Razorpay Magic Checkout Integration: Setup Guide by Rajiul Rayhan';
const description =
  'Razorpay Magic Checkout integration and setup guide by Rajiul Rayhan: orders with line items, one-click checkout, shipping and coupon APIs, COD, webhooks.';
const published = '2026-12-13';

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  keywords: [
    'Razorpay Magic Checkout integration',
    'Rajiul Rayhan',
    'Razorpay Magic Checkout',
    'Razorpay setup',
    'Razorpay Magic Checkout setup',
    'Razorpay one click checkout',
    'Razorpay integration Next.js',
    'Razorpay COD integration',
    'Rajiul Islam Rayhan',
  ],
  authors: [{ name: site.name, url: siteUrl() }],
  alternates: { canonical: path },
  openGraph: {
    type: 'article',
    url: path,
    title,
    description,
    publishedTime: published,
    authors: [site.name],
  },
  twitter: { title, description },
};

const faqs = [
  {
    q: 'What is Razorpay Magic Checkout?',
    a: 'Razorpay Magic Checkout is a one-click checkout for Indian online stores. Returning shoppers get saved addresses filled in from Razorpay’s network, can pay online or choose cash on delivery, and can apply coupons inside the same checkout window.',
  },
  {
    q: 'What is the difference between Razorpay setup for Standard Checkout and Magic Checkout?',
    a: 'A standard Razorpay setup only needs an order amount. Magic Checkout also needs line_items and line_items_total on the order, the magic-checkout.js script, the one_click_checkout option, and server endpoints for shipping and coupons. If line_items_total is missing, the order falls back to Standard Checkout.',
  },
  {
    q: 'Can Rajiul Rayhan set up Razorpay Magic Checkout for my store?',
    a: 'Yes. Rajiul Rayhan has built a Razorpay Magic Checkout integration with cash on delivery, coupons and Shiprocket shipping for the Momenzi jewellery store, and can do the same for custom Next.js, React or Node.js stores.',
  },
];

function structuredData() {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${url}${path}#article`,
        headline: title,
        description,
        url: `${url}${path}`,
        datePublished: published,
        dateModified: published,
        inLanguage: 'en',
        keywords: 'Razorpay Magic Checkout integration, Razorpay setup, Rajiul Rayhan',
        author: { '@id': `${url}/#person` },
        publisher: { '@id': `${url}/#person` },
        mainEntityOfPage: `${url}${path}`,
      },
      {
        '@type': 'Person',
        '@id': `${url}/#person`,
        name: site.name,
        alternateName: site.alternateNames,
        url,
        jobTitle: 'Full-Stack Developer',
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

const orderCode = `// Server: create the order (amounts in paise)
const order = await razorpay.orders.create({
  amount: 249900,
  currency: 'INR',
  receipt: 'order_1042',
  line_items_total: 249900,
  line_items: [
    {
      sku: 'RING-ROSE-07',
      variant_id: 'rose-gold-7',
      name: 'Rose Gold Ring',
      description: 'Size 7',
      price: 299900,
      offer_price: 249900,
      quantity: 1,
      image_url: 'https://example.com/ring.jpg',
    },
  ],
});`;

const checkoutCode = `<script src="https://checkout.razorpay.com/v1/magic-checkout.js"></script>

const rzp = new Razorpay({
  key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
  order_id: order.id,
  name: 'Your Store',
  one_click_checkout: true,
  show_coupons: true,
  prefill: { name, email, contact: '+919000000000' },
  handler: (res) => verifyOnServer(res),
});
rzp.open();`;

const verifyCode = `import crypto from 'crypto';

const expected = crypto
  .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
  .update(\`\${savedOrderId}|\${razorpay_payment_id}\`)
  .digest('hex');

const isValid = expected === razorpay_signature;`;

export default function RazorpayMagicCheckoutPost() {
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
            <Eyebrow>Payments · E-commerce · India</Eyebrow>
            <h1>
              <span className="lime">Razorpay Magic Checkout integration</span>
              : a practical setup guide
            </h1>
            <p className="seo-lead">
              By Rajiul Rayhan · Published 13 December 2026. A slow checkout
              loses sales, and in India cash on delivery adds a second
              problem: returned orders. Razorpay Magic Checkout tackles both.
              In this guide I explain how a Razorpay Magic Checkout
              integration works, what the Razorpay setup needs, and what I
              learned adding it to a live jewellery store.
            </p>
          </header>

          <section>
            <h2>What is Razorpay Magic Checkout?</h2>
            <p>
              Razorpay Magic Checkout is a one-click checkout for Indian
              direct-to-consumer brands. When a shopper enters their phone
              number, Razorpay recognises them from its network and fills in
              their saved addresses. They pick a shipping method, apply a
              coupon and pay by UPI, card, netbanking or cash on delivery, all
              in one window and without filling out a long form.
            </p>
            <p>The main benefits for a store owner are:</p>
            <ul>
              <li>
                <strong>Faster checkout and higher conversion,</strong> because
                returning shoppers skip address entry.
              </li>
              <li>
                <strong>Prepaid and COD in one flow,</strong> with optional COD
                fees.
              </li>
              <li>
                <strong>Fewer RTOs.</strong> Razorpay can block COD for buyers
                with a history of returns and flag incomplete addresses.
              </li>
              <li>
                <strong>Coupons inside checkout,</strong> so discounts are applied
                without sending the buyer back to the cart.
              </li>
            </ul>
          </section>

          <section>
            <h2>Razorpay setup before you write code</h2>
            <p>
              Magic Checkout is available in India and has to be activated on
              your account, so the Razorpay setup starts in the Dashboard, not
              in your code editor:
            </p>
            <ol>
              <li>
                Request Magic Checkout activation from Razorpay, and ask Support
                to enable COD if you need it.
              </li>
              <li>Generate your API key ID and key secret.</li>
              <li>
                In the Magic Checkout settings, add your shipping info URL and
                your get-promotions and apply-promotion URLs.
              </li>
              <li>
                Create a webhook for events such as <code>order.paid</code>,{' '}
                <code>order.placed</code> and <code>payment.failed</code>.
              </li>
            </ol>
            <p>
              On Shopify or WooCommerce, Razorpay&apos;s plugins handle most of
              this. For a custom store built with Next.js, React or Node.js,
              you integrate it yourself in four steps.
            </p>
          </section>

          <section>
            <h2>Step 1: Create an order with line items</h2>
            <p>
              This is where a Razorpay Magic Checkout integration differs from
              Standard Checkout. The order must include{' '}
              <code>line_items</code> and <code>line_items_total</code>. If{' '}
              <code>line_items_total</code> is missing, Razorpay quietly falls
              back to Standard Checkout. All amounts are in paise.
            </p>
            <pre>
              <code>{orderCode}</code>
            </pre>
          </section>

          <section>
            <h2>Step 2: Open Magic Checkout in the browser</h2>
            <p>
              Load <code>magic-checkout.js</code> instead of the standard
              script. Then pass <code>one_click_checkout: true</code>. Without
              it, the regular checkout opens.
            </p>
            <pre>
              <code>{checkoutCode}</code>
            </pre>
          </section>

          <section>
            <h2>Step 3: Shipping and coupon endpoints</h2>
            <p>
              During checkout, Razorpay calls your server. The shipping
              endpoint receives the order and the buyer&apos;s pincodes and returns
              which shipping methods are serviceable, with{' '}
              <code>shipping_fee</code>, <code>cod</code> and{' '}
              <code>cod_fee</code> for each one. The promotion endpoints list
              available coupons and validate a code when the buyer applies it.
            </p>
            <p>
              Keep these endpoints fast and fully server-side. They must be
              publicly reachable, so treat every request as untrusted and look
              up prices and stock from your own database. Test each endpoint
              with Razorpay&apos;s test mode before going live, because a slow or
              failing response blocks the buyer at checkout.
            </p>
          </section>

          <section>
            <h2>Step 4: Verify the payment and use webhooks</h2>
            <p>
              After a prepaid payment, verify the signature on your server.
              Use the order ID you saved, not the one returned to the browser:
            </p>
            <pre>
              <code>{verifyCode}</code>
            </pre>
            <p>
              Cash-on-delivery orders do not return a payment signature in the
              same way. They arrive as <code>order.placed</code>, while prepaid
              orders arrive as <code>order.paid</code>. Make your webhook the
              source of truth so an order is never lost if the buyer closes
              the tab.
            </p>
          </section>

          <section>
            <h2>Real project: Momenzi jewellery store</h2>
            <p>
              I recently completed a Razorpay Magic Checkout integration for{' '}
              <a href="https://momenzi.com" target="_blank" rel="noopener">
                Momenzi
              </a>
              , a jewellery e-commerce store built with Next.js, Prisma and
              PostgreSQL. The checkout supports prepaid and COD orders,
              coupons from the admin panel, and Shiprocket shipping. Three
              lessons from that build:
            </p>
            <ul>
              <li>
                <strong>Send correct line items.</strong> Product names, images
                and offer prices appear inside the checkout, so mismatches look
                unprofessional and confuse buyers.
              </li>
              <li>
                <strong>Connect shipping to your courier.</strong> I linked the
                shipping endpoint to Shiprocket&apos;s serviceability check, so
                buyers only see couriers that deliver to their pincode.
              </li>
              <li>
                <strong>Handle the webhook once.</strong> Razorpay can send the
                same event more than once, so updating the order idempotently
                prevents double stock deductions.
              </li>
            </ul>
          </section>

          <section>
            <h2>Common mistakes to avoid</h2>
            <ul>
              <li>
                Forgetting <code>line_items_total</code> and wondering why
                Standard Checkout appears.
              </li>
              <li>
                Reducing <code>amount</code> for a discount but not{' '}
                <code>line_items_total</code>, or the other way round.
              </li>
              <li>
                Sending a <code>cod_fee</code> while <code>cod</code> is false.
                Set it to 0.
              </li>
              <li>Exposing the key secret in client-side code.</li>
              <li>Marking orders as paid from the browser callback alone.</li>
            </ul>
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
              Need a Razorpay setup <span className="lime">that just works?</span>
            </h2>
            <p>
              I&apos;m Rajiul Rayhan, a full-stack developer who builds
              e-commerce stores with Next.js, React and Node.js. If you want a
              Razorpay Magic Checkout integration with COD, coupons and
              shipping done properly, tell me about your store.
            </p>
            <div className="seo-actions">
              <Link href="/contact" className="portfolio-button button-primary">
                Talk to me <ArrowUpRight size={16} />
              </Link>
            </div>
          </section>
        </article>
      </main>
    </PortfolioShell>
  );
}
