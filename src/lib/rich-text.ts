import { z } from 'zod';

/**
 * Short formatted text (Inquiry questions and answers), saved as Quill's Delta in JSON: {v: 1, delta}.
 * No HTML is saved. The server keeps only the formats below, because a client writes some of it.
 */
export type Op = { insert: string; attributes?: Record<string, unknown> };

const attributes = z
  .object({
    bold: z.literal(true).optional().catch(undefined),
    italic: z.literal(true).optional().catch(undefined),
    underline: z.literal(true).optional().catch(undefined),
    list: z.enum(['ordered', 'bullet']).optional().catch(undefined),
    indent: z.number().int().min(1).max(8).optional().catch(undefined),
    link: z.string().max(2000).regex(/^(https?:|mailto:|tel:)/i).optional().catch(undefined),
  })
  .optional()
  .catch(undefined);

const saved = z.object({
  delta: z.object({ ops: z.array(z.object({ insert: z.string(), attributes })).max(2000) }),
});

/** The saved text's operations; an empty list when it cannot be read. */
export function richTextOps(content: string): Op[] {
  try {
    return saved.parse(JSON.parse(content)).delta.ops as Op[];
  } catch {
    return [];
  }
}

/** As plain text, for emails: list lines start with "- ". */
export function richTextPlain(content: string) {
  const lines: string[] = [];
  let line = '';
  for (const { insert, attributes } of richTextOps(content)) {
    const parts = insert.split('\n');
    parts.forEach((part, index) => {
      line += part;
      if (index === parts.length - 1) return;
      lines.push(attributes?.list ? `- ${line}` : line);
      line = '';
    });
  }
  return [...lines, line].join('\n').trim();
}

/** Checks and cleans text from an editor before it is saved. */
export const richText = (maxText: number, emptyMessage: string) =>
  z
    .string()
    .max(100_000)
    .transform((content) => JSON.stringify({ v: 1, delta: { ops: richTextOps(content) } }))
    .refine((content) => richTextPlain(content).replace(/^- $/gm, '').trim(), emptyMessage)
    .refine((content) => richTextPlain(content).length <= maxText, `Too long: ${maxText} characters at most.`);
