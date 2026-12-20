import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Client dashboard',
  robots: { index: false, follow: false },
};

/** The client portal: apart from /admin, with its own login. Uses the admin's dark theme. */
export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin-root admin-shell dark min-h-screen bg-background text-foreground">{children}</div>;
}
