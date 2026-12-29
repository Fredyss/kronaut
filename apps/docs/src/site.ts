import { stripTypeScriptTypes } from 'node:module';
import { llmsIndex, markdownFile, sitemap } from './feeds.ts';
import { movedAnchors } from './guide.ts';
import { notFoundHtml, pageHtml } from './html/layout.ts';
import type { LinkMap } from './markdown/links.ts';
import { type Rendered, renderPage } from './markdown/render.ts';
import { outline } from './outline.ts';
import { type Page, urlOf } from './page.ts';
import { DOCS_URL, readRepo } from './repo.ts';
import { searchEntries } from './search.ts';

export interface Site {
  readonly pages: readonly Page[];
  readonly rendered: ReadonlyMap<Page, Rendered>;
  readonly files: ReadonlyMap<string, string>;
}

function brokenLinks(rendered: ReadonlyMap<Page, Rendered>): readonly string[] {
  const anchors = new Map(
    [...rendered].map(([page, { headings }]) => [
      urlOf(page.path),
      new Set(headings.map(({ id }) => id)),
    ]),
  );
  return [...rendered].flatMap(([page, { links }]) =>
    links
      .filter((link) => link.startsWith('/') || link.startsWith('#'))
      .filter((link) => {
        const [path = '', anchor = ''] = link.split('#');
        const ids = anchors.get(path === '' ? urlOf(page.path) : path);
        return ids === undefined || (anchor !== '' && !ids.has(anchor));
      })
      .map((link) => `${page.source}: ${link}`),
  );
}

export function buildSite(): Site {
  const pages = outline();
  const map: LinkMap = { pages: new Set(pages.map(({ path }) => path)), moved: movedAnchors() };
  const rendered = new Map(pages.map((page) => [page, renderPage(page, map)]));
  const broken = brokenLinks(rendered);
  if (broken.length > 0) throw new Error(`These links lead nowhere:\n${broken.join('\n')}`);
  const files = new Map<string, string>([
    ['404.html', notFoundHtml(pages)],
    [
      'search-index.js',
      `export const entries = ${JSON.stringify(pages.flatMap(searchEntries))};\n`,
    ],
    ['docs.js', stripTypeScriptTypes(readRepo('apps/docs/src/client/docs.ts'))],
    ['sitemap.xml', sitemap(pages)],
    ['robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${DOCS_URL}/sitemap.xml\n`],
    ['llms.txt', llmsIndex(pages)],
    ['llms-full.txt', pages.map((page) => markdownFile(page, map)).join('\n')],
  ]);
  for (const [page, html] of rendered) {
    files.set(`${page.path}.html`, pageHtml(pages, page, html));
    files.set(`${page.path}.md`, markdownFile(page, map));
  }
  return { pages, rendered, files };
}
