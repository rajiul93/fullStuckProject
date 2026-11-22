import Image from 'next/image';
import Link from 'next/link';

export function Brand() {
  return (
    <Link
      href="/#home"
      className="portfolio-brand"
      aria-label="Rajiul Rayhan — home"
    >
      <Image
        src="/images/logo-rayhan-signature.png"
        alt=""
        width={785}
        height={200}
        className="brand-logo"
        priority
      />
    </Link>
  );
}
