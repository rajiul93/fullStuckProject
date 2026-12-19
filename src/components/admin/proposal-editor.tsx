'use client';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import type Quill from 'quill';
import 'quill/dist/quill.snow.css';
import 'quill-table-better/dist/quill-table-better.css';

/**
 * The proposal body in Quill 2 with tables (quill-table-better) and images. Images, whether chosen
 * with the toolbar button, pasted or dropped, are uploaded first (`uploadImage`, to R2) and only
 * their link goes into the text; Quill alone would embed them as huge base64 strings.
 *
 * Quill is loaded in the browser only. The saved content is read once (`initialContent`); every
 * edit is passed to `onChange`.
 *
 * Saved as JSON {v: 1, delta, html}: the Delta (Quill's own format) is what loads back; the HTML is
 * kept for showing or printing the proposal elsewhere. Plain HTML loads too.
 */
export function proposalHtml(content: string) {
  try {
    const parsed = JSON.parse(content) as { html?: string };
    return parsed.html ?? '';
  } catch {
    return content;
  }
}

export default function ProposalEditor({
  initialContent,
  onChange,
  uploadImage,
}: {
  initialContent: string;
  onChange: (html: string) => void;
  uploadImage: (file: File) => Promise<string>;
}) {
  const holder = useRef<HTMLDivElement>(null);
  // The latest callbacks, without re-creating the editor when the parent re-renders.
  const callbacks = useRef({ onChange, uploadImage });
  useEffect(() => {
    callbacks.current = { onChange, uploadImage };
  });

  useEffect(() => {
    let quill: Quill | null = null;
    let cancelled = false;
    const host = holder.current;
    if (!host) return;

    (async () => {
      const [{ default: QuillClass }, { default: QuillTableBetter }] = await Promise.all([
        import('quill'),
        import('quill-table-better'),
      ]);
      if (cancelled) return;
      QuillClass.register({ 'modules/table-better': QuillTableBetter }, true);

      const editorEl = document.createElement('div');
      host.replaceChildren(editorEl);

      async function insertImages(range: { index: number } | null, files: File[]) {
        const editor = quill!;
        let index = range?.index ?? editor.getLength();
        for (const file of files) {
          if (!file.type.startsWith('image/')) continue;
          const toastId = toast.loading(`ছবি upload হচ্ছে: ${file.name}`);
          try {
            const url = await callbacks.current.uploadImage(file);
            editor.insertEmbed(index, 'image', url, 'user');
            index += 1;
            editor.setSelection(index, 0, 'silent');
            toast.success('ছবি যোগ হলো', { id: toastId });
          } catch (error) {
            toast.error((error as Error).message, { id: toastId });
          }
        }
      }

      quill = new QuillClass(editorEl, {
        theme: 'snow',
        placeholder: 'Requirement, scope, milestone, শর্ত… (table আর ছবি দেওয়া যায়)',
        modules: {
          toolbar: {
            container: [
              [{ header: [1, 2, 3, false] }],
              ['bold', 'italic', 'underline', 'strike'],
              [{ color: [] }, { background: [] }],
              [{ list: 'ordered' }, { list: 'bullet' }, { align: [] }],
              ['link', 'image', 'table-better'],
              ['clean'],
            ],
            handlers: {
              image() {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = 'image/*';
                input.multiple = true;
                input.onchange = () => void insertImages(quill!.getSelection(true), Array.from(input.files ?? []));
                input.click();
              },
            },
          },
          // Pasted or dropped images go through the same upload.
          uploader: {
            mimetypes: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'],
            handler(range: { index: number }, files: File[]) {
              void insertImages(range, files);
            },
          },
          table: false,
          'table-better': {
            language: 'en_US',
            menus: ['column', 'row', 'merge', 'table', 'cell', 'wrap', 'copy', 'delete'],
            toolbarTable: true,
          },
          keyboard: { bindings: QuillTableBetter.keyboardBindings },
        },
      });
      if (initialContent) {
        let delta: unknown = null;
        try {
          delta = (JSON.parse(initialContent) as { delta?: unknown }).delta ?? null;
        } catch {
          /* plain HTML from before */
        }
        // updateContents into the empty editor, never setContents or dangerouslyPasteHTML: those
        // leave quill-table-better's cells empty (its README says the same).
        quill.updateContents(
          (delta ?? quill.clipboard.convert({ html: initialContent })) as Parameters<Quill['updateContents']>[0],
          'silent',
        );
      }
      // root.innerHTML, not getSemanticHTML(): Quill 2.0.3's semantic HTML turns every space into
      // &nbsp;, so long lines would never wrap.
      quill.on('text-change', () =>
        callbacks.current.onChange(JSON.stringify({ v: 1, delta: quill!.getContents(), html: quill!.root.innerHTML })),
      );
    })().catch((error) => {
      console.error('Proposal editor failed to load', error);
      toast.error('Editor লোড হলো না। পাতাটা আবার খোলো।');
    });

    return () => {
      cancelled = true;
      quill = null;
      host.replaceChildren();
    };
    // initialContent is read once, when the editor is made.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={holder} className="proposal-editor" />;
}
