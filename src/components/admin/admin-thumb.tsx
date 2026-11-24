import Image from 'next/image';

/**
 * Small, lazy-loaded thumbnail for admin grids. Uploads are often 2 MB+ PNGs;
 * next/image serves a ~400px AVIF/WebP instead of the original file.
 */
export default function AdminThumb({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      width={400}
      height={256}
      sizes="(min-width: 768px) 260px, 50vw"
      loading="lazy"
      className={className}
    />
  );
}
