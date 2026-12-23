import { type Page, urlOf } from './page.ts';
import { DOCS_URL } from './repo.ts';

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

export function markdownFile(page: Page): string {
  return `# ${page.title}\n\n${page.description}\n\n${page.markdown.trim()}\n`;
}
