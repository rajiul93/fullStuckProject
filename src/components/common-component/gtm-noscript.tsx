'use client';
import { usePathname } from 'next/navigation';
import { UNTRACKED_PATHS } from '@/lib/analytics';

/** GTM's no-JavaScript fallback, left out of the private areas. */
export function GtmNoscript({ id }: { id: string }) {
  const pathname = usePathname();
  if (UNTRACKED_PATHS.test(pathname ?? '')) return null;
  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${id}`}
        height="0"
        width="0"
        style={{ display: 'none', visibility: 'hidden' }}
      />
    </noscript>
  );
}
