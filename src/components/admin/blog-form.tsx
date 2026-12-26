'use client';
import { FormEvent, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ArrowLeft, Eye } from 'lucide-react';
import { MAX_TITLE_WORDS, slugify, wordCount, type BlogInput } from '@/lib/blog';
import { adminApi } from './api';
import { editorHtml } from './blog-html';
import { fieldClass } from './deal-form';
import SquareImage from './square-image';

// Quill touches `document`, so it loads in the browser only.
const Editor = dynamic(() => import('./proposal-editor'), {
  ssr: false,
  loading: () => <p className="text-sm text-muted-foreground">Editor লোড হচ্ছে…</p>,
});

type Post = { id: string; slug: string; title: string; image: string; content: string; published: boolean };

async function upload(file: File) {
  const form = new FormData();
  form.append('file', file);
  const { image } = await adminApi<{ image: { url: string } }>('/api/admin/media', { method: 'POST', body: form });
  return image.url;
}

/** Loads the post first, so the form and its editor start with what was saved. */
export default function BlogForm({ id }: { id?: string }) {
  const [post, setPost] = useState<Post | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!id) return;
    adminApi<{ post: Post }>(`/api/admin/blogs/${id}`)
      .then(({ post }) => setPost(post))
      .catch((e: Error) => setError(e.message));
  }, [id]);

  if (error) return <p role="alert" className="text-sm text-red-400">{error}</p>;
  if (id && !post) return <p role="status" className="text-sm text-muted-foreground">লোড হচ্ছে…</p>;
  return <Fields post={post} />;
}

function Fields({ post }: { post: Post | null }) {
  const router = useRouter();
  const [title, setTitle] = useState(post?.title ?? '');
  const [image, setImage] = useState(post?.image ?? '');
  const [content, setContent] = useState(post?.content ?? '');
  const [saved, setSaved] = useState({ title, slug: post?.slug ?? '', published: post?.published ?? false });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const live = saved.published;
  const words = wordCount(title);
  const tooLong = words > MAX_TITLE_WORDS;
  const canSave = !saving && !!title.trim() && !tooLong;
  const renamed = !post || title.trim() !== saved.title;

  // Written but not saved: ask before leaving the page.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function save(published: boolean) {
    if (published && !image) return void toast.error('থাম্বনেইল দাও।');
    setSaving(true);
    try {
      const body: BlogInput = { title, image, content, html: editorHtml(content), published };
      const { post: result } = await adminApi<{ post: { id: string; slug: string } }>(post ? `/api/admin/blogs/${post.id}` : '/api/admin/blogs', {
        method: post ? 'PUT' : 'POST',
        body: JSON.stringify(body),
      });
      setDirty(false);
      setSaved({ title: title.trim(), slug: result.slug, published });
      toast.success(published ? (live ? 'ব্লগ সেভ হলো' : 'ব্লগ publish হলো') : live ? 'সাইট থেকে সরিয়ে draft করা হলো' : 'Draft সেভ হলো');
      // A new draft goes on in its own edit page.
      if (!post) router.push(published ? '/admin/blogs' : `/admin/blogs/${result.id}`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    // Enter in the title saves it as it is now, a draft or live; it never publishes.
    <form
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        void save(live);
      }}
      className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/admin/blogs"
          onClick={(e) => {
            if (dirty && !confirm('ব্লগটা সেভ করা হয়নি। ছেড়ে যাবে?')) e.preventDefault();
          }}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={15} /> Blogs
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold">{post ? 'ব্লগ এডিট' : 'নতুন ব্লগ'}</h1>
          <span className={`mr-auto rounded-full px-2.5 py-0.5 text-xs ${live ? 'bg-emerald-400/20 text-emerald-400' : 'bg-amber-400/20 text-amber-400'}`}>{live ? 'Published' : 'Draft'}</span>
          {dirty && <span className="text-xs text-amber-400">সেভ করা হয়নি</span>}
          {live && (
            <a href={`/blogs/${saved.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm hover:border-primary">
              <Eye size={15} /> View
            </a>
          )}
          {live ? (
            <>
              <button
                type="button"
                disabled={!canSave}
                onClick={() => confirm('ব্লগটা সাইট থেকে সরিয়ে draft করবে?') && void save(false)}
                className="rounded-lg border border-border px-4 py-2 text-sm hover:border-primary disabled:opacity-50"
              >
                Draft-এ নাও
              </button>
              <button disabled={!canSave || !dirty} className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
                {saving ? 'সেভ হচ্ছে…' : 'সেভ করো'}
              </button>
            </>
          ) : (
            <>
              <button disabled={!canSave || !dirty} className="rounded-lg border border-border px-4 py-2 text-sm hover:border-primary disabled:opacity-50">
                {saving ? 'সেভ হচ্ছে…' : 'Draft সেভ করো'}
              </button>
              <button type="button" disabled={!canSave} onClick={() => void save(true)} className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
                Publish করো
              </button>
            </>
          )}
        </div>
      </div>

      <section className="space-y-5 rounded-xl border border-border bg-card p-4 md:p-6">
        <div className="space-y-1.5">
          <span className="text-sm font-medium">থাম্বনেইল</span>
          <SquareImage
            value={image}
            onChange={(url) => {
              setImage(url);
              setDirty(true);
            }}
            upload={upload}
          />
        </div>
        <label className="block space-y-1.5">
          <span className="flex justify-between text-sm font-medium">
            টাইটেল
            <span className={`text-xs font-normal ${tooLong ? 'text-rose-400' : 'text-muted-foreground'}`}>
              {words}/{MAX_TITLE_WORDS} শব্দ
            </span>
          </span>
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setDirty(true);
            }}
            required
            maxLength={1000}
            aria-invalid={tooLong}
            className={`${fieldClass} text-base ${tooLong ? 'border-rose-400' : ''}`}
          />
          <span className="block break-all text-xs text-muted-foreground">
            {title.trim() ? `লিংক: /blogs/${renamed ? slugify(title) : saved.slug}` : 'টাইটেল থেকে লিংক নিজে তৈরি হবে।'}
            {live && renamed && title.trim() && ' (আগের লিংকে গেলেও এখানেই আসবে)'}
          </span>
        </label>
        <div className="space-y-1.5">
          <span className="text-sm font-medium">বর্ণনা</span>
          <Editor
            initialContent={content}
            onChange={(value) => {
              setContent(value);
              setDirty(true);
            }}
            uploadImage={upload}
            codeTools
            placeholder="ব্লগের লেখা… (ছবি, table, লিংক, কোড সবই দেওয়া যায়)"
          />
        </div>
      </section>
    </form>
  );
}
