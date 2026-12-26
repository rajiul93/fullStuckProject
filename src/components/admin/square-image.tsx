'use client';
import { useRef, useState } from 'react';
import Cropper, { type Area } from 'react-easy-crop';
import 'react-easy-crop/react-easy-crop.css';
import { toast } from 'sonner';
import { ImagePlus } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AdminThumb from './admin-thumb';

const MAX_SIDE = 1200;

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('ছবিটা খোলা যায়নি। অন্য ছবি দাও।'));
    image.src = url;
  });
}

/** Cuts the square out and makes it at most 1200 × 1200, which also keeps it under the upload limit. */
async function cutSquare(image: HTMLImageElement, area: Area, name: string) {
  const side = Math.min(MAX_SIDE, Math.round(area.width));
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side;
  canvas.getContext('2d')!.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, side, side);
  // Safari cannot write WebP and gives a PNG instead: the name follows what was really made.
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9));
  if (!blob) throw new Error('ছবিটা কাটা যায়নি। আবার চেষ্টা করো।');
  return new File([blob], `${name.replace(/\.[^.]+$/, '')}.${blob.type.split('/')[1]}`, { type: blob.type });
}

/**
 * A 1:1 picture: a square one uploads at once; any other shape opens the cropper first.
 * `upload` stores the file and gives its address back.
 */
export default function SquareImage({ value, onChange, upload }: { value: string; onChange: (url: string) => void; upload: (file: File) => Promise<string> }) {
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<{ image: HTMLImageElement; name: string } | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);

  function close() {
    if (picked) URL.revokeObjectURL(picked.image.src);
    setPicked(null);
  }

  async function save(image: HTMLImageElement, square: Area, name: string) {
    setBusy(true);
    try {
      onChange(await upload(await cutSquare(image, square, name)));
      toast.success('থাম্বনেইল যোগ হলো');
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function pick(file: File | undefined) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const image = await loadImage(url);
      const { naturalWidth: width, naturalHeight: height } = image;
      if (Math.abs(width / height - 1) <= 0.005) {
        await save(image, { x: 0, y: 0, width: Math.min(width, height), height: Math.min(width, height) }, file.name);
        URL.revokeObjectURL(url);
        return;
      }
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setArea(null);
      setPicked({ image, name: file.name });
    } catch (e) {
      URL.revokeObjectURL(url);
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        aria-label="থাম্বনেইল বাছো"
        className="flex size-40 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-background text-muted-foreground hover:border-primary disabled:opacity-60"
      >
        {value ? <AdminThumb src={value} alt="থাম্বনেইল" className="size-full object-cover" /> : <ImagePlus size={28} />}
      </button>
      <div className="space-y-2">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="rounded-lg border border-border px-3 py-1.5 text-sm hover:border-primary disabled:opacity-50">
          {busy && !picked ? 'Upload হচ্ছে…' : value ? 'ছবি বদলাও' : 'ছবি বাছো'}
        </button>
        <p className="max-w-xs text-xs text-muted-foreground">১:১ (চারকোনা সমান) ছবি। অন্য মাপের ছবি দিলে এখানেই কেটে নিতে পারবে।</p>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        aria-label="থাম্বনেইলের ফাইল"
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = ''; // the same file can be chosen again
        }}
      />

      <Dialog open={picked !== null} onOpenChange={(open) => !open && !busy && close()}>
        <DialogContent className="admin-root dark sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>ছবিটা ১:১ করে কাটো</DialogTitle>
            <DialogDescription>টেনে জায়গা ঠিক করো, নিচের দাগ দিয়ে বড়-ছোট করো।</DialogDescription>
          </DialogHeader>
          {picked && (
            <div className="relative h-72 overflow-hidden rounded-lg bg-black sm:h-80">
              <Cropper
                image={picked.image.src}
                aspect={1}
                crop={crop}
                zoom={zoom}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, pixels) => setArea(pixels)}
              />
            </div>
          )}
          <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="বড়-ছোট করো" className="w-full accent-[hsl(var(--primary))]" />
          <div className="flex justify-end gap-2">
            <button type="button" disabled={busy} onClick={close} className="rounded-lg border border-border px-4 py-2 text-sm">
              না
            </button>
            <button
              type="button"
              disabled={busy || !area}
              onClick={async () => {
                if (picked && area && (await save(picked.image, area, picked.name))) close();
              }}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
            >
              {busy ? 'Upload হচ্ছে…' : 'কেটে বসাও'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
