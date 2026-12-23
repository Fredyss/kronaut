import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ROOT } from './repo.ts';
import { buildSite } from './site.ts';

const OUT = join(ROOT, 'apps/docs/dist/site');
const SHARED = [
  'geist.woff2',
  'favicon.svg',
  ...['calendar', 'approval', 'composer'].flatMap((name) => [
    `img/${name}.webp`,
    `img/${name}-m.webp`,
  ]),
];

const { pages, files } = buildSite();
mkdirSync(OUT, { recursive: true });
for (const name of readdirSync(OUT)) rmSync(join(OUT, name), { recursive: true });
cpSync(join(ROOT, 'apps/docs/assets'), OUT, { recursive: true });
for (const file of SHARED) cpSync(join(ROOT, 'site', file), join(OUT, file));
for (const [path, text] of files) {
  mkdirSync(dirname(join(OUT, path)), { recursive: true });
  writeFileSync(join(OUT, path), text);
}
process.stdout.write(`${pages.length} pages in apps/docs/dist/site\n`);
