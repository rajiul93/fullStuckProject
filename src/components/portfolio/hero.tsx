import Image from 'next/image';
import { ArrowRight, Code2, Database } from 'lucide-react';
import {
  SiCloudflare,
  SiExpress,
  SiGithub,
  SiMongodb,
  SiMongoose,
  SiNextdotjs,
  SiNodedotjs,
  SiPostgresql,
  SiPrisma,
  SiReact,
  SiRedis,
  SiSupabase,
  SiTailwindcss,
  SiTypescript,
} from 'react-icons/si';
import Resume from '@/components/common-component/resume/resume';
import { Reveal } from './motion';

const stack = [
            { name: 'React', Icon: SiReact, color: '#61dafb' },
            { name: 'Next.js', Icon: SiNextdotjs, color: '#f4f5f4' },
            { name: 'TypeScript', Icon: SiTypescript, color: '#3178c6' },
            { name: 'Tailwind CSS', Icon: SiTailwindcss, color: '#38bdf8' },
            { name: 'Node.js', Icon: SiNodedotjs, color: '#83b449' },
            { name: 'Express', Icon: SiExpress, color: '#f4f5f4' },
            { name: 'MongoDB', Icon: SiMongodb, color: '#47a248' },
            { name: 'Mongoose', Icon: SiMongoose, color: '#c94040' },
            { name: 'Prisma', Icon: SiPrisma, color: '#f4f5f4' },
            { name: 'PostgreSQL', Icon: SiPostgresql, color: '#4f8fd6' },
            { name: 'Neon DB', Icon: Database, color: '#00e599' },
            { name: 'Redis', Icon: SiRedis, color: '#ff4438' },
            { name: 'Cloudflare', Icon: SiCloudflare, color: '#f38020' },
            { name: 'GitHub', Icon: SiGithub, color: '#f4f5f4' },
            { name: 'Supabase', Icon: SiSupabase, color: '#3ecf8e' },
          ];
const stackRowA = stack.slice(0, Math.ceil(stack.length / 2));
const stackRowB = stack.slice(Math.ceil(stack.length / 2));

export default function PortfolioHero() {
  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="portfolio-hero portfolio-container"
    >
      <Reveal className="hero-copy" group>
        {/* Hidden for now — restore to bring back the eyebrow line.
        <div data-reveal-item className="hero-intro">
          <span className="status-dot" /> MERN STACK DEVELOPER · FRONT-END
          FOCUS
        </div>
        */}
        <h1 data-reveal-item id="hero-title">
          <span className="sr-only">Rajiul Islam Rayhan — </span>
          Full-stack <span>engineer.</span>
        </h1>
        <p data-reveal-item className="hero-description">
          I&apos;m Rajiul Islam Rayhan — a Full-stack developer who starts with your
          business, not the code. I take the time to understand what you or
          your team really need, then design and build the product around it:
          fast, accessible React &amp; Next.js interfaces backed by Node.js,
          Express &amp; MongoDB APIs.
        </p>
        <div data-reveal-item className="hero-actions">
          <a href="#selected-work" className="portfolio-button button-primary">
            Explore my work <ArrowRight size={18} />
          </a>
          <Resume
            label="Download résumé"
            className="portfolio-button button-secondary"
          />
        </div>
        <div
          data-reveal-item
          className="hero-stack"
          aria-label="Core technologies"
        >
          {stack.map(({ name, Icon, color }) => (
            <span key={name}>
              <Icon size={23} style={{ color }} aria-hidden="true" />
              <span>{name}</span>
            </span>
          ))}
        </div>
        {/* Mobile: two auto-scrolling rows (opposite directions) instead of a tall wrapped list. */}
        <div data-reveal-item className="hero-marquee" aria-hidden="true">
          {[stackRowA, stackRowB].map((row, rowIndex) => (
            <div
              key={rowIndex}
              className={`hero-marquee-track${rowIndex ? ' is-reverse' : ''}`}
            >
              {[...row, ...row].map(({ name, Icon, color }, i) => (
                <span key={`${name}-${i}`}>
                  <Icon size={18} style={{ color }} />
                  {name}
                </span>
              ))}
            </div>
          ))}
        </div>
      </Reveal>
      <Reveal className="hero-portrait-wrap">
        <div className="hero-portrait">
          <span className="portrait-outline" aria-hidden="true" />
          <div className="portrait-note" aria-hidden="true">
            <span className="portrait-note-kicker">
              <span className="portrait-note-dot" /> Craft principle
            </span>
            <span className="portrait-note-text">
              Build interfaces
              <br />
              that <em>matter.</em>
            </span>
          </div>
          <Image
            src="/images/rajiul-hero-cutout.png"
            alt="Portrait of Rajiul Islam Rayhan wearing a black blazer"
            fill
            priority
            sizes="(min-width: 1024px) 440px, (min-width: 640px) 480px, 85vw"
            className="portrait-image"
          />
          <div className="portrait-caption">
            <span className="portrait-avatar">
              <Code2 size={20} />
            </span>
            <div>
              <strong>Rajiul Islam Rayhan</strong>
              <span>Full-Stack Developer</span>
              <small>Built around your business.</small>
            </div>
          </div>
          <div className="portrait-tech" aria-label="Primary stack">
            <div className="portrait-tech-icons">
              {[
                { name: 'React', Icon: SiReact, color: '#61dafb' },
                { name: 'Next.js', Icon: SiNextdotjs, color: '#f4f5f4' },
                { name: 'TypeScript', Icon: SiTypescript, color: '#3178c6' },
                { name: 'Node.js', Icon: SiNodedotjs, color: '#83b449' },
                { name: 'PostgreSQL', Icon: SiPostgresql, color: '#4f8fd6' },
              ].map(({ name, Icon, color }) => (
                <span key={name} className="portrait-tech-icon" title={name}>
                  <Icon style={{ color }} aria-hidden="true" />
                  <span className="sr-only">{name}</span>
                </span>
              ))}
            </div>
            <div className="portrait-tech-label">
              <strong>End-to-end stack</strong>
              <small>UI · API · Database</small>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
