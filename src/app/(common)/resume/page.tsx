import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/site';
import { Suspense } from 'react';
import ResumePageClient from './resume-client';

export const metadata: Metadata = pageMetadata({
  title: 'Résumé',
  description:
    'Résumé of Rajiul Islam — full-stack developer working across React, Next.js, TypeScript, Node.js and PostgreSQL.',
  path: '/resume',
});

const ResumePage = () => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ResumePageClient />
    </Suspense>
  );
};

export default ResumePage;
