'use client';
import { FormEvent, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ImagePlus, Star, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AdminThumb from '@/components/admin/admin-thumb';
import { clientApi } from './api';

type Review = { rating: number; text: string; imageUrl: string | null };

/** "Review" on a work card: a dialog for stars, a few words and a picture. Sent again, it updates. */
export default function ReviewButton({ dealId, title, review }: { dealId: string; title: string; review: Review | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState(review?.text ?? '');
  const [imageUrl, setImageUrl] = useState<string | null>(review?.imageUrl ?? null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  async function upload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const { image } = await clientApi<{ image: { url: string } }>(`/api/client/deals/${dealId}/review/image`, { method: 'POST', body: form });
      setImageUrl(image.url);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!rating) return toast.error('Please choose a star rating.');
    setSaving(true);
    try {
      await clientApi(`/api/client/deals/${dealId}/review`, { method: 'PUT', body: JSON.stringify({ rating, text, imageUrl }) });
      toast.success('Thank you for your review!');
      setOpen(false);
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  const shown = hover || rating;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-primary/50 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/10"
      >
        <Star size={12} className={review ? 'fill-primary' : ''} /> {review ? 'Your review' : 'Review'}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="admin-root dark max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Review our work</DialogTitle>
            <DialogDescription className="break-words">{title}</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-5">
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Your rating</legend>
              <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-label={`${value} star${value > 1 ? 's' : ''}`}
                    aria-pressed={rating === value}
                    onMouseEnter={() => setHover(value)}
                    onClick={() => setRating(value)}
                    className="rounded p-0.5"
                  >
                    <Star size={30} className={value <= shown ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground'} />
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Your words</span>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder="How was working with us?"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
              />
            </label>
            <div className="space-y-1.5">
              <span className="text-sm font-medium">Picture (optional)</span>
              {imageUrl ? (
                <div className="relative w-fit">
                  <AdminThumb src={imageUrl} alt="Review picture" className="h-32 w-auto rounded-lg border border-border object-cover" />
                  <button
                    type="button"
                    aria-label="Remove picture"
                    onClick={() => setImageUrl(null)}
                    className="absolute -right-2 -top-2 rounded-full bg-background p-1 shadow ring-1 ring-border"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInput.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border px-3 py-6 text-sm text-muted-foreground hover:border-primary/60 hover:text-foreground disabled:opacity-50"
                >
                  <ImagePlus size={18} /> {uploading ? 'Uploading…' : 'Add a picture'}
                </button>
              )}
              <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => void upload(e.target.files?.[0])} />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-border px-4 py-2 text-sm">
                Cancel
              </button>
              <button disabled={saving || uploading || !rating || !text.trim()} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50">
                {saving ? 'Sending…' : review ? 'Update review' : 'Send review'}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
