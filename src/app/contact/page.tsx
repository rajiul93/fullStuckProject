import { pageMetadata } from '@/lib/site';
import { PortfolioShell } from '@/components/portfolio/shell';
import PortfolioContact from '@/components/portfolio/contact';

export const metadata = pageMetadata({
  title: 'Contact — Hire a Full-Stack Developer',
  description:
    'Get in touch with Rajiul Islam Rayhan for full-stack React, Next.js and Node.js projects, remote roles or freelance work. Email hello@rajiulrayhan.com.',
  path: '/contact',
});
export default function ContactPage() {
  return (
    <PortfolioShell>
      <main id="main-content" className="portfolio-contact-page">
        <PortfolioContact />
      </main>
    </PortfolioShell>
  );
}
