import type { Metadata } from 'next';
import { Brain, Code2, Compass, Lightbulb, Telescope } from 'lucide-react';
import { PortfolioShell } from '@/components/portfolio/shell';
import { Eyebrow, SectionHeading } from '@/components/portfolio/section-heading';
import { thinkingCards } from '@/content/thinking';
import { pageMetadata } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'My Thinking',
  description:
    'How Rajiul Islam Rayhan thinks about problems, work, ideas and keeping pace with technology.',
  path: '/my-thinking',
});

const icons: Record<string, typeof Brain> = {
  'how-i-think': Brain,
  'the-mindset': Compass,
  'ideas-and-insights': Lightbulb,
  'beyond-the-code': Code2,
  'future-notes': Telescope,
};

/** Where "More about me" leads: one full-width card, with all its text, per entry in content/thinking.ts. */
export default function MyThinkingPage() {
  return (
    <PortfolioShell>
      <main id="main-content" className="portfolio-container portfolio-articles-page">
        <SectionHeading as="h1" id="thinking-heading" eyebrow="More about me" title="My Thinking" />
        <p className="thinking-intro">
          My resume says what I have done. This page is about how I think: the way I approach
          problems, the ideas I keep coming back to, and how I try to keep pace with technology.
        </p>
        <div className="thinking-list">
          {thinkingCards.map(({ id, title, summary, sections }, index) => {
            const Icon = icons[id] ?? Lightbulb;
            return (
              <article key={id} id={id} className="thinking-card" aria-labelledby={`${id}-title`}>
                <header>
                  <Icon size={34} strokeWidth={1.25} aria-hidden="true" />
                  <Eyebrow>{String(index + 1).padStart(2, '0')}</Eyebrow>
                  <h2 id={`${id}-title`}>{title}</h2>
                  <p>{summary}</p>
                </header>
                <div className="thinking-sections">
                  {sections.map(({ heading, paragraphs, points }) => (
                    <section key={heading}>
                      <h3>{heading}</h3>
                      {paragraphs?.map((text) => <p key={text}>{text}</p>)}
                      {points && (
                        <ul>
                          {points.map((point) => (
                            <li key={point}>{point}</li>
                          ))}
                        </ul>
                      )}
                    </section>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </PortfolioShell>
  );
}
