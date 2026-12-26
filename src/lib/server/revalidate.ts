import 'server-only';
import { revalidatePath } from 'next/cache';

// Public project pages are cached (ISR); call after any admin change so visitors see it immediately.
export function revalidatePublicProjects() {
  revalidatePath('/');
  revalidatePath('/api/projects');
}

/** After a blog post is added, changed or deleted: its page, the list, the home page and the sitemap. */
export function revalidateBlogs() {
  revalidatePath('/');
  revalidatePath('/blogs');
  revalidatePath('/blogs/[slug]', 'page');
  revalidatePath('/sitemap.xml');
}
