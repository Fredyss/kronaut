import { unescapeHtml } from './html/escape.ts';
import { slugger } from './markdown/slug.ts';
import { type Page, plain, urlOf } from './page.ts';

export interface Entry {
  readonly url: string;
  readonly page: string;
  readonly heading: string;
  readonly text: string;
}

const TEXT_MAX = 700;
const FENCE = /```[\s\S]*?```/g;
const IMAGE = /!\[[^\]]*\]\([^)]*\)/g;
const DETAILS = /<details>[\s\S]*?<\/details>/g;

function textOf(markdown: string): string {
  const prose = markdown
    .replace(IMAGE, '')
    .replace(/^\|[-|\s]+\|$/gm, '')
    .replace(/^(?:-|\d+\.) /gm, '')
    .replace(/[|#>]/g, ' ');
  return unescapeHtml(plain(prose)).slice(0, TEXT_MAX);
}

export function searchEntries(page: Page): readonly Entry[] {
  const slug = slugger();
  const [intro = '', ...parts] = page.markdown
    .replace(DETAILS, '')
    .replace(FENCE, '')
    .split(/^#{2,3} /m);
  const own = { url: urlOf(page.path), page: page.title, heading: '' };
  return [
    { ...own, text: `${page.description} ${textOf(intro)}`.trim() },
    ...parts.map((part) => {
      const [title = '', ...rest] = part.split('\n');
      const heading = plain(title);
      const url = `${urlOf(page.path)}#${slug(heading)}`;
      return { ...own, url, heading, text: textOf(rest.join('\n')) };
    }),
  ];
}
