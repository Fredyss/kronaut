export interface Page {
  readonly path: string;
  readonly group: string;
  readonly title: string;
  readonly description: string;
  readonly markdown: string;
  readonly source: string;
}

const HEAD = /^# (.+)\n+([^\n]+)\n*/;
const LINK = /\[([^\]]+)\]\([^)]+\)/g;

export function plain(markdown: string): string {
  return markdown.replace(LINK, '$1').replace(/[*`]/g, '').replace(/\s+/g, ' ').trim();
}

export function pageFrom(place: Pick<Page, 'path' | 'group' | 'source'>, document: string): Page {
  const [head, title, lead] = HEAD.exec(document) ?? [];
  if (head === undefined || title === undefined || lead === undefined) {
    throw new Error(`${place.source} must start with a "# Title" line and a one-line description.`);
  }
  return { ...place, title, description: plain(lead), markdown: document.slice(head.length) };
}

export function urlOf(path: string): string {
  return path === 'index' ? '/' : `/${path}`;
}
