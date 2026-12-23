import type { Heading, Rendered } from '../markdown/render.ts';
import { type Page, urlOf } from '../page.ts';
import { DOCS_URL, REPO_URL, SITE_URL } from '../repo.ts';
import { escapeHtml } from './escape.ts';

const MARK =
  '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4" aria-hidden="true"><circle cx="24" cy="24" r="20"/><path d="M17 13v22M19 24 31 13"/><path d="m19 24 12 11"/></svg>';

function menu(pages: readonly Page[], current: Page | null): string {
  const groups = Map.groupBy(pages, ({ group }) => group);
  return [...groups]
    .map(([group, members]) => {
      const items = members.map((page) => {
        const here = page === current ? ' aria-current="page"' : '';
        return `<li><a href="${urlOf(page.path)}"${here}>${escapeHtml(page.title)}</a></li>`;
      });
      return `<h2>${escapeHtml(group)}</h2><ul>${items.join('')}</ul>`;
    })
    .join('');
}

function contents(headings: readonly Heading[]): string {
  const shown = headings.filter(({ depth }) => depth === 2 || depth === 3);
  if (shown.length < 2) return '';
  const items = shown.map(
    ({ depth, id, text }) => `<li class="d${depth}"><a href="#${id}">${escapeHtml(text)}</a></li>`,
  );
  return `<nav class="toc" aria-labelledby="toc-title"><h2 id="toc-title">On this page</h2><ul>${items.join('')}</ul></nav>`;
}

function neighbours(pages: readonly Page[], page: Page): string {
  const at = pages.indexOf(page);
  const link = (other: Page | undefined, rel: string, label: string) =>
    other === undefined
      ? '<span></span>'
      : `<a rel="${rel}" href="${urlOf(other.path)}"><small>${label}</small>${escapeHtml(other.title)}</a>`;
  return `<nav class="turn" aria-label="Previous and next page">${link(pages[at - 1], 'prev', 'Previous')}${link(pages[at + 1], 'next', 'Next')}</nav>`;
}

function head(title: string, description: string, url: string | null): string {
  const about = escapeHtml(description);
  const name = escapeHtml(title);
  const address =
    url === null
      ? '<meta name="robots" content="noindex">'
      : `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}">`;
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${name}</title>
<meta name="description" content="${about}">
${address}
<meta property="og:type" content="article">
<meta property="og:site_name" content="Kronaut docs">
<meta property="og:title" content="${name}">
<meta property="og:description" content="${about}">
<meta property="og:image" content="${SITE_URL}/img/share.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/geist.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/docs.css">
<link rel="stylesheet" href="/text.css">
<link rel="stylesheet" href="/search.css">
<link rel="stylesheet" href="/small.css">
<script src="/theme.js"></script>
<script src="/docs.js" type="module"></script>`;
}

function shell(headHtml: string, menuHtml: string, main: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
${headHtml}
</head>
<body>
<a class="skip" href="#main">Skip to the text</a>
<header class="top">
<a class="logo" href="/">${MARK}<span>Kronaut <b>Docs</b></span></a>
<button type="button" class="find" id="find"><span>Search the docs</span><kbd>/</kbd></button>
<nav aria-label="Site"><a href="${SITE_URL}">kronautai.com</a><a href="${REPO_URL}">GitHub</a><button type="button" id="theme" aria-label="Switch between light and dark"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button></nav>
</header>
<details class="pocket"><summary>All pages</summary><nav aria-label="All pages">${menuHtml}</nav></details>
<div class="frame">
<nav class="side" aria-label="Pages">${menuHtml}</nav>
${main}
</div>
<dialog id="search" aria-label="Search the docs"><form method="dialog"><input type="search" id="query" placeholder="What are you looking for?" aria-label="Search the docs" autocomplete="off"><button>Close</button></form><p id="found" role="status"></p><ol id="results"></ol></dialog>
</body>
</html>
`;
}

export function pageHtml(pages: readonly Page[], page: Page, rendered: Rendered): string {
  const home = page.path === 'index';
  const title = home ? 'Kronaut docs' : `${page.title} · Kronaut docs`;
  const crumb = home ? '' : `<p class="crumb">${escapeHtml(page.group)}</p>`;
  const edit = `<p class="edit"><a href="${REPO_URL}/blob/main/${page.source}">See this page's source on GitHub</a></p>`;
  const main = `<main id="main"${home ? ' class="home"' : ''}><article>${crumb}<h1>${escapeHtml(page.title)}</h1><p class="lead">${escapeHtml(page.description)}</p>
${rendered.html}</article>${edit}${neighbours(pages, page)}</main>${contents(rendered.headings)}`;
  const url = `${DOCS_URL}${urlOf(page.path)}`;
  return shell(head(title, page.description, url), menu(pages, page), main);
}

export function notFoundHtml(pages: readonly Page[]): string {
  const main =
    '<main id="main"><article><h1>This page isn\'t here</h1><p class="lead">It may have moved. Search the docs or pick a page from the list.</p><p><a href="/">Back to the start</a></p></article></main>';
  return shell(
    head('Page not found · Kronaut docs', 'This page is not here.', null),
    menu(pages, null),
    main,
  );
}
