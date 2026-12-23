'use client';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import type Quill from 'quill';
import { richTextOps } from '@/lib/rich-text';
import 'quill/dist/quill.snow.css';

/**
 * A small Quill editor for short text: bold, italic, underline, lists and links. `readOnly` only
 * shows the text. The content is read once (`initialContent`); every edit goes to `onChange` as the
 * JSON of lib/rich-text, or '' when nothing is written.
 */
export default function RichText({
  initialContent = '',
  onChange,
  label,
  placeholder = '',
  readOnly = false,
}: {
  initialContent?: string;
  onChange?: (content: string) => void;
  /** Names the box for screen readers. */
  label?: string;
  placeholder?: string;
  readOnly?: boolean;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const callback = useRef(onChange);
  useEffect(() => {
    callback.current = onChange;
  });

  useEffect(() => {
    let cancelled = false;
    const host = holder.current;
    if (!host) return;

    (async () => {
      const { default: QuillClass } = await import('quill');
      if (cancelled) return;
      const editorEl = document.createElement('div');
      host.replaceChildren(editorEl);
      const quill: Quill = new QuillClass(editorEl, {
        theme: 'snow',
        readOnly,
        placeholder,
        formats: ['bold', 'italic', 'underline', 'list', 'indent', 'link'],
        modules: { toolbar: readOnly ? false : [['bold', 'italic', 'underline'], [{ list: 'ordered' }, { list: 'bullet' }], ['link']] },
      });
      if (label) quill.root.setAttribute('aria-label', label);
      quill.setContents(richTextOps(initialContent), 'silent');
      quill.on('text-change', () =>
        callback.current?.(quill.getText().trim() ? JSON.stringify({ v: 1, delta: quill.getContents() }) : ''),
      );
    })().catch((error) => {
      console.error('Editor failed to load', error);
      toast.error('The editor did not load. Please reload the page.');
    });

    return () => {
      cancelled = true;
      host.replaceChildren();
    };
    // initialContent is read once, when the editor is made.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={holder} className={`proposal-editor rich-text ${readOnly ? 'proposal-view' : ''}`} />;
}
