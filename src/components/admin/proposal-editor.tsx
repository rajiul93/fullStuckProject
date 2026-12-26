'use client';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import type Quill from 'quill';
import { CHANGE_COLORS } from '@/lib/portal';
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
  readOnly = false,
  compareTo,
  reportInitial = false,
  codeTools = false,
  placeholder = 'Requirement, scope, milestone, শর্ত… (table আর ছবি দেওয়া যায়)',
}: {
  initialContent: string;
  onChange?: (html: string) => void;
  uploadImage?: (file: File) => Promise<string>;
  /** Shows the proposal without a toolbar or editing (the client portal's view). */
  readOnly?: boolean;
  /**
   * Read-only review: the saved content `initialContent` is compared with this older version and
   * shown with what changed marked (added text green, removed text red and struck through).
   */
  compareTo?: string;
  /** Also calls onChange once the saved content is loaded, so it is sent back in Delta form. */
  reportInitial?: boolean;
  /** Adds quote, inline code and code block to the toolbar (blog posts). */
  codeTools?: boolean;
  placeholder?: string;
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
      const [{ default: QuillClass, Delta }, { default: QuillTableBetter }] = await Promise.all([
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
            const url = await callbacks.current.uploadImage!(file);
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
        readOnly,
        placeholder: readOnly ? '' : placeholder,
        modules: readOnly
          ? {
              // quill-table-better reads the toolbar when it starts (tables won't load without it),
              // so read-only keeps a one-button toolbar that CSS hides (.proposal-view).
              toolbar: { container: [['table-better']] },
              table: false,
              'table-better': { language: 'en_US', menus: [], toolbarTable: false },
            }
          : {
          toolbar: {
            container: [
              [{ header: [1, 2, 3, false] }],
              ['bold', 'italic', 'underline', 'strike'],
              [{ color: [] }, { background: [] }],
              [{ list: 'ordered' }, { list: 'bullet' }, { align: [] }],
              ['link', 'image', 'table-better'],
              ...(codeTools ? [['blockquote', 'code', 'code-block']] : []),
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
      // Saved content as a Delta: JSON {delta}, or plain HTML from before.
      const toDelta = (content: string) => {
        if (!content) return new Delta();
        try {
          const ops = (JSON.parse(content) as { delta?: { ops?: unknown } }).delta?.ops;
          if (Array.isArray(ops)) return new Delta(ops);
        } catch {
          /* plain HTML from before */
        }
        return quill!.clipboard.convert({ html: content });
      };
      // updateContents into the empty editor, never setContents or dangerouslyPasteHTML: those
      // leave quill-table-better's cells empty (its README says the same).
      if (compareTo !== undefined) {
        const before = toDelta(compareTo);
        const marked = new Delta();
        for (const op of before.diff(toDelta(initialContent)).ops) {
          if (op.insert !== undefined) marked.insert(op.insert, { ...op.attributes, background: CHANGE_COLORS.added });
          else if (op.delete) marked.retain(op.delete, { background: CHANGE_COLORS.removed, strike: true });
          else if (op.retain !== undefined)
            marked.retain(op.retain, op.attributes ? { ...op.attributes, background: CHANGE_COLORS.restyled } : undefined);
        }
        quill.updateContents(before.compose(marked), 'silent');
      } else if (initialContent) {
        quill.updateContents(toDelta(initialContent), 'silent');
      }
      // root.innerHTML, not getSemanticHTML(): Quill 2.0.3's semantic HTML turns every space into
      // &nbsp;, so long lines would never wrap.
      const report = () =>
        callbacks.current.onChange?.(JSON.stringify({ v: 1, delta: quill!.getContents(), html: quill!.root.innerHTML }));
      quill.on('text-change', report);
      if (reportInitial) report();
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

  return <div ref={holder} className={readOnly ? 'proposal-editor proposal-view' : 'proposal-editor'} />;
}
