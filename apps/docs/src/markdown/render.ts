import { Marked, type Tokens } from 'marked';
import { escapeHtml } from '../html/escape.ts';
import type { Page } from '../page.ts';
import { plain } from '../page.ts';
import { isExternal, type LinkMap, resolveLink } from './links.ts';
import { slugger } from './slug.ts';

export interface Heading {
  readonly depth: number;
  readonly id: string;
  readonly text: string;
}

export interface Rendered {
  readonly html: string;
  readonly headings: readonly Heading[];
  readonly links: readonly string[];
}

const COPYABLE = new Set(['sh', 'json', 'yaml', 'js', 'python', 'toml']);

function codeBlock(text: string, lang: string): string {
  const copy = COPYABLE.has(lang) ? '<button type="button" class="copy">Copy</button>' : '';
  return `<div class="code"><pre tabindex="0"><code>${escapeHtml(text)}</code></pre>${copy}</div>\n`;
}

function image({ href, text }: Tokens.Image): string {
  const phone = href.replace(/\.webp$/, '-m.webp');
  return `<picture><source media="(max-width: 700px)" srcset="${phone}" width="780" height="1688"><img src="${href}" alt="${escapeHtml(text)}" width="1920" height="1080" loading="lazy"></picture>`;
}

export function renderPage(page: Page, map: LinkMap): Rendered {
  const headings: Heading[] = [];
  const links: string[] = [];
  const slug = slugger();
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth, text }) {
        const id = slug(plain(text));
        headings.push({ depth, id, text: plain(text) });
        const label = this.parser.parseInline(tokens);
        return `<h${depth} id="${id}">${label}<a class="anchor" href="#${id}" aria-label="Link to this section">#</a></h${depth}>\n`;
      },
      link({ href, tokens }) {
        const target = resolveLink(href, page.source, map);
        links.push(target);
        const rel = isExternal(target) ? ' rel="noopener"' : '';
        return `<a href="${escapeHtml(target)}"${rel}>${this.parser.parseInline(tokens)}</a>`;
      },
      code: ({ text, lang }) => codeBlock(text, lang ?? ''),
      image,
    },
  });
  const html = (marked.parse(page.markdown, { async: false }) as string)
    .replaceAll(
      '<table>',
      '<div class="table" role="region" aria-label="Table" tabindex="0"><table>',
    )
    .replaceAll('</table>', '</table></div>');
  return { html, headings, links };
}
