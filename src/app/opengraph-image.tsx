import { ImageResponse } from 'next/og';
import { site } from '@/lib/site';

export const alt = site.title;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const stack = [
  'React',
  'Next.js',
  'TypeScript',
  'Node.js',
  'PostgreSQL',
  'Prisma',
  'MongoDB',
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          background:
            'radial-gradient(circle at 85% 15%, #1d2b16 0%, #0d1417 55%)',
          color: '#f1f3f1',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            fontSize: 24,
            color: '#9da9b1',
            letterSpacing: 6,
          }}
        >
          <div
            style={{
              width: 12,
              height: 12,
              borderRadius: 12,
              background: '#baff4b',
            }}
          />
          RAJIULRAYHAN.COM
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 40, color: '#c5cdd0' }}>{site.name}</div>
          <div
            style={{
              display: 'flex',
              fontSize: 104,
              fontWeight: 800,
              letterSpacing: -4,
              lineHeight: 1.05,
              marginTop: 8,
            }}
          >
            Full-stack&nbsp;
            <span style={{ color: '#baff4b' }}>engineer.</span>
          </div>
          <div style={{ fontSize: 34, color: '#9da9b1', marginTop: 20 }}>
            Built around your business.
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          {stack.map((name) => (
            <div
              key={name}
              style={{
                display: 'flex',
                padding: '8px 18px',
                borderRadius: 999,
                border: '1px solid #34444c',
                background: '#111a1e',
                fontSize: 24,
                color: '#d4dcdc',
              }}
            >
              {name}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
