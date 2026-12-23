import { unescapeHtml } from './html/escape.ts';
import { type LinkMap, resolveLink } from './markdown/links.ts';
import { type Page, urlOf } from './page.ts';
import { DOCS_URL } from './repo.ts';

const LINK = /\]\(([^)\s]+)\)/g;

function textUrl(page: Page): string {
  return `${DOCS_URL}/${page.path}.md`;
}

export function sitemap(pages: readonly Page[]): string {
  const urls = pages.map((page) => `<url><loc>${DOCS_URL}${urlOf(page.path)}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export function llmsIndex(pages: readonly Page[]): string {
  const groups = [...Map.groupBy(pages, ({ group }) => group)].map(([group, members]) => {
    const lines = members.map((page) => `- [${page.title}](${textUrl(page)}): ${page.description}`);
    return `## ${group}\n\n${lines.join('\n')}`;
  });
  return `# Kronaut docs\n\n> Kronaut is a self-hostable social media scheduler. AI agents plan posts through MCP or a REST API, and a person approves what gets published.\n\n${groups.join('\n\n')}\n`;
}

export function markdownFile(page: Page, map: LinkMap): string {
  const text = page.markdown.trim().replace(LINK, (_, href: string) => {
    const target = resolveLink(href, page.source, map);
    if (target.startsWith('#')) return `](${DOCS_URL}${urlOf(page.path)}${target})`;
    return `](${target.startsWith('/') ? DOCS_URL : ''}${target})`;
  });
  return `# ${page.title}\n\n${page.description}\n\n${unescapeHtml(text)}\n`;
}
