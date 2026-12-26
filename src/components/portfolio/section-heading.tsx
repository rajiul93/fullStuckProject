import type { ReactNode } from 'react';

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="portfolio-eyebrow">
      {children}
      <span aria-hidden="true" />
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  id,
  as: Heading = 'h2',
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  id: string;
  /** `h1` where this heading names the whole page. */
  as?: 'h1' | 'h2';
  children?: ReactNode;
}) {
  return (
    <div className="portfolio-section-heading">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <Heading id={id}>{title}</Heading>
      </div>
      {children}
    </div>
  );
}
