import { createHmac } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { WEBHOOK_EVENT_TYPES } from '@kronaut/contract';
import { encodePublicId } from '@kronaut/core';
import { manifests } from '@kronaut/providers/manifests';
import { expect, test } from 'vitest';
import { keyOperations } from './api/operations.ts';
import { renderPage } from './markdown/render.ts';
import { expandNetworks, NETWORKS } from './networks/expand.ts';
import { ROOT, readRepo } from './repo.ts';
import { searchEntries } from './search.ts';
import { buildSite } from './site.ts';

const site = buildSite();
const MARKS = /!\[|\]\(|\*\*|&(?:amp|lt|gt|quot);/;
const BUILT_IN_ANOTHER_PAGE = ['discord_bot'];

function markdownOf(path: string): string {
  const page = site.pages.find((candidate) => candidate.path === path);
  if (page === undefined) throw new Error(`There is no page ${path}.`);
  return page.markdown;
}

test('every search result opens a page at a heading that exists', () => {
  const lost = site.pages.flatMap(searchEntries).filter(({ url }) => {
    const [path = '', anchor] = url.split('#');
    const html = site.files.get(path === '/' ? 'index.html' : `${path.slice(1)}.html`);
    return html === undefined || (anchor !== undefined && !html.includes(`id="${anchor}"`));
  });

  expect(lost).toEqual([]);
});

test('search excerpts hold prose, not Markdown marks', () => {
  const marked = site.pages.flatMap(searchEntries).filter(({ text }) => MARKS.test(text));

  expect(marked).toEqual([]);
});

test('the tools page lists exactly the tools the MCP server offers', () => {
  const snapshot = readRepo('apps/server/src/actors/mcp/__snapshots__/tools-list.test.ts.snap');
  const offered = [...snapshot.matchAll(/^ {6}"name": "([a-z_]+)"/gm)].map(([, name]) => name);
  const listed = [...markdownOf('agents/tools').matchAll(/^\| `([a-z_]+)`/gm)].map(
    ([, name]) => name,
  );

  expect(offered.length).toBeGreaterThan(0);
  expect(listed.toSorted()).toEqual(offered.toSorted());
});

test('the webhooks page lists exactly the events Kronaut sends', () => {
  const rows = [...markdownOf('api/webhooks').matchAll(/^\| (`[a-z_.`, ]+`) \|/gm)];
  const listed = rows.flatMap(([, names = '']) => names.replaceAll('`', '').split(', '));

  expect(listed.toSorted()).toEqual([...WEBHOOK_EVENT_TYPES].toSorted());
});

test('every route an API key may use has its own section', () => {
  const pages = site.pages.filter(({ path }) => path.startsWith('api/'));
  const text = pages.map(({ markdown }) => markdown).join('\n');
  const missing = keyOperations()
    .filter(({ tags }) => tags[0] !== 'mcp')
    .filter(({ operationId }) => !text.includes(`**Operation:** \`${operationId}\``));

  expect(missing).toEqual([]);
});

test('every network in the code has a page with its limits', () => {
  const documented = [...NETWORKS.map(({ id }) => id), ...BUILT_IN_ANOTHER_PAGE];

  expect(documented.toSorted()).toEqual(manifests.map(({ id }) => id).toSorted());
  for (const { path } of NETWORKS) expect(markdownOf(path)).toContain('| What | Limit |');
});

test('a misspelled directive stops the build', () => {
  expect(() => expandNetworks('{{limit:x_com}}')).toThrow('Unknown directive {{limit:x_com}}.');
});

test('every page written by hand is in the menu once', () => {
  const written = readdirSync(join(ROOT, 'apps/docs/content'), {
    recursive: true,
    encoding: 'utf8',
  })
    .filter((file) => file.endsWith('.md'))
    .map((file) => file.replace(/\.md$/, '').replace(/^(.+)\/index$/, '$1'));
  const paths = site.pages.map(({ path }) => path);

  expect(new Set(paths).size).toBe(paths.length);
  expect(written.filter((path) => !paths.includes(path))).toEqual([]);
});

test('an imported row may take a queue slot instead of a time', () => {
  const [, importing = ''] = markdownOf('api/posts').split('## Import posts');

  expect(importing).toMatch(/`rows\[\]\.schedule\.mode` \| [^|]*queue[^|]* \| required/);
  expect(importing).toMatch(/`rows\[\]\.schedule\.scheduleLocal` \| [^|]* \| optional/);
});

test('the Markdown copies hold plain characters and links that work from anywhere', () => {
  const copies = [...site.files].filter(([file]) => file.endsWith('.md')).map(([, text]) => text);
  const relative = copies.flatMap((text) => text.match(/\]\((?!https?:|mailto:)[^)]*\)/g) ?? []);

  expect(relative).toEqual([]);
  expect(copies.filter((text) => /&(?:amp|lt|gt|quot);/.test(text))).toEqual([]);
});

test('code on a page is shown, never run', () => {
  const page = {
    path: 'x',
    group: 'x',
    title: 'x',
    description: 'x',
    source: 'x.md',
    markdown: '```html\n<script>alert(1)</script>\n```',
  };
  const { html } = renderPage(page, { pages: new Set(), moved: new Map() });

  expect(html).toContain('&lt;script&gt;');
  expect(html).not.toContain('<script>');
});

test('no page loads or runs anything from another origin or inline', () => {
  const html = [...site.files].filter(([file]) => file.endsWith('.html')).map(([, text]) => text);
  const inline = /<script(?![^>]*\ssrc=)|\son[a-z]+="|\sstyle="/;
  const loaded =
    /<(?:img|script|source|link(?![^>]*rel="canonical"))[^>]*\s(?:src|srcset|href)="(?!\/(?!\/))/;

  expect(html.filter((text) => inline.test(text) || loaded.test(text))).toEqual([]);
});

test('the pictures the pages show are shipped by the build', () => {
  const build = readFileSync(join(ROOT, 'apps/docs/src/build.ts'), 'utf8');
  const shown = [...site.files.values()].flatMap((text) =>
    [...text.matchAll(/src="\/img\/([a-z]+)\.webp"/g)].map(([, name]) => name ?? ''),
  );

  expect([...new Set(shown)].filter((name) => !build.includes(`'${name}'`))).toEqual([]);
});

const PAGE = readRepo('apps/docs/content/api/webhooks.md');
const samples = [...PAGE.matchAll(/```js\n([\s\S]*?)```/g)].map(([, code]) => code ?? '');

async function sampleWith(name: string): Promise<Record<string, unknown>> {
  const code = samples.find((sample) => sample.includes(`function ${name}(`));
  if (code === undefined) throw new Error(`The webhooks page has no ${name} sample.`);
  return await import(`data:text/javascript,${encodeURIComponent(code)}`);
}

const SECRET = `whsec_${Buffer.from('a secret of the endpoint').toString('base64')}`;
const BODY = '{"type":"post.approved"}';

function headers(time: number, body = BODY) {
  const key = Buffer.from(SECRET.replace('whsec_', ''), 'base64');
  const signature = createHmac('sha256', key).update(`evt_1.${time}.${body}`).digest('base64');
  return {
    'webhook-id': 'evt_1',
    'webhook-timestamp': String(time),
    'webhook-signature': `v1,bm90IHRoaXMgb25l v1,${signature}`,
  };
}

test('the webhook sample takes a signed request and refuses a changed or an old one', async () => {
  const { isFromKronaut } = await sampleWith('isFromKronaut');
  const check = isFromKronaut as (h: object, body: string, secret: string) => boolean;
  const now = Math.floor(performance.timeOrigin / 1000);

  expect(check(headers(now), BODY, SECRET)).toBe(true);
  expect(check(headers(now), `${BODY} `, SECRET)).toBe(false);
  expect(check(headers(now - 3600), BODY, SECRET)).toBe(false);
  expect(check({}, BODY, SECRET)).toBe(false);
  expect(check({ 'webhook-id': 'evt_1' }, BODY, SECRET)).toBe(false);
});

test('the id sample gives the id the API uses', async () => {
  const { apiId } = await sampleWith('apiId');
  const convert = apiId as (prefix: string, uuid: string) => string;
  const uuid = '019b4b7e-1c2d-7abc-8def-0123456789ab';

  expect(convert('post', uuid)).toBe(encodePublicId('post', uuid));
  expect(convert('acct', uuid)).toBe(encodePublicId('socialAccount', uuid));
});
