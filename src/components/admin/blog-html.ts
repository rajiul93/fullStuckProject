/**
 * Quill's editor HTML as ordinary web HTML (browser only). Quill keeps every list in an <ol> with
 * the kind on each item, code as a stack of <div>s, and adds helper elements of its own.
 */
export function editorHtml(content: string) {
  let html = content;
  try {
    html = (JSON.parse(content) as { html?: string }).html ?? '';
  } catch {
    /* plain HTML: an article that began in the code and was not edited yet */
  }
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  body.querySelectorAll('.ql-ui, temporary').forEach((el) => el.remove());

  body.querySelectorAll('.ql-code-block-container').forEach((block) => {
    const pre = document.createElement('pre');
    const code = pre.appendChild(document.createElement('code'));
    code.textContent = [...block.querySelectorAll('.ql-code-block')].map((line) => line.textContent).join('\n');
    block.replaceWith(pre);
  });

  body.querySelectorAll('ol').forEach((list) => {
    const lists: HTMLElement[] = [];
    let kind = '';
    for (const item of [...list.children]) {
      const tag = item.getAttribute('data-list') === 'bullet' ? 'ul' : 'ol';
      if (tag !== kind) lists.push(document.createElement((kind = tag)));
      lists[lists.length - 1].append(item);
    }
    list.replaceWith(...lists);
  });

  // Blank lines left at the end.
  while (body.lastElementChild?.tagName === 'P' && !body.lastElementChild.textContent?.trim() && !body.lastElementChild.querySelector('img'))
    body.lastElementChild.remove();
  return body.innerHTML;
}
