'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Eye, ImageIcon, Plus, SquarePen, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AdminThumb from './admin-thumb';
import { adminApi } from './api';

type Post = { id: string; slug: string; title: string; image: string; published: boolean };
const action = 'inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-sm';

/** Every blog post: its picture and title, with View, Edit and Delete on the right. */
export default function BlogsTable() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState<Post | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    adminApi<{ posts: Post[] }>('/api/admin/blogs')
      .then(({ posts }) => {
        setPosts(posts);
        setError('');
      })
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function remove(post: Post) {
    setBusy(true);
    try {
      await adminApi(`/api/admin/blogs/${post.id}`, { method: 'DELETE' });
      toast.success('ব্লগটা মুছে ফেলা হলো');
      setDeleting(null);
      load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Blogs</h1>
        <Link href="/admin/blogs/new" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          <Plus size={15} /> নতুন ব্লগ
        </Link>
      </div>

      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      {!posts && !error && <p role="status" className="text-sm text-muted-foreground">লোড হচ্ছে…</p>}
      {posts && !posts.length && <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">এখনো কোনো ব্লগ নেই।</p>}

      {!!posts?.length && (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20 pl-4">ছবি</TableHead>
                <TableHead>টাইটেল</TableHead>
                <TableHead className="pr-4 text-right">কাজ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {posts.map((post) => (
                <TableRow key={post.id}>
                  <TableCell className="pl-4">
                    {post.image ? (
                      <AdminThumb src={post.image} alt="" className="size-14 rounded-lg border border-border object-cover" />
                    ) : (
                      <span className="flex size-14 items-center justify-center rounded-lg border border-dashed border-border text-muted-foreground">
                        <ImageIcon size={18} />
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="min-w-32 whitespace-normal break-words font-medium">
                    {post.title}
                    {!post.published && <span className="ml-2 rounded-full bg-amber-400/20 px-2 py-0.5 text-xs text-amber-400">Draft</span>}
                  </TableCell>
                  <TableCell className="pr-4">
                    {/* Icons only on a phone, where three words would not fit. */}
                    <div className="flex justify-end gap-2">
                      {/* A draft has no public page to view. */}
                      {post.published && (
                        <a href={`/blogs/${post.slug}`} target="_blank" rel="noopener noreferrer" aria-label={`View: ${post.title}`} className={`${action} hover:border-primary hover:text-primary`}>
                          <Eye size={15} /> <span className="hidden sm:inline">View</span>
                        </a>
                      )}
                      <Link href={`/admin/blogs/${post.id}`} aria-label={`Edit: ${post.title}`} className={`${action} hover:border-primary hover:text-primary`}>
                        <SquarePen size={15} /> <span className="hidden sm:inline">Edit</span>
                      </Link>
                      <button type="button" onClick={() => setDeleting(post)} aria-label={`Delete: ${post.title}`} className={`${action} text-rose-400 hover:border-rose-400`}>
                        <Trash2 size={15} /> <span className="hidden sm:inline">Delete</span>
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={deleting !== null} onOpenChange={(open) => !open && !busy && setDeleting(null)}>
        <DialogContent className="admin-root dark sm:max-w-md">
          <DialogHeader>
            <DialogTitle>ব্লগটা মুছে ফেলতে চাও?</DialogTitle>
            <DialogDescription>
              &ldquo;{deleting?.title}&rdquo; {deleting?.published ? 'সাইট থেকেও চলে যাবে, আর ফেরানো যাবে না।' : 'draft-টা আর ফেরানো যাবে না।'}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => setDeleting(null)} className="rounded-lg border border-border px-4 py-2 text-sm">
              না
            </button>
            <button type="button" disabled={busy} onClick={() => deleting && void remove(deleting)} className="rounded-lg bg-rose-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
              {busy ? 'মুছছে…' : 'হ্যাঁ, মুছে ফেলো'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
