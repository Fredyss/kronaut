import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { referencePages } from './api/reference.ts';
import { selfHostingPages } from './guide.ts';
import { expandNetworks, NETWORKS } from './networks/expand.ts';
import { type Page, pageFrom } from './page.ts';
import { ROOT, readRepo } from './repo.ts';

const CONTENT = 'apps/docs/content';

const WRITTEN: readonly (readonly [group: string, paths: readonly string[]])[] = [
  ['Start', ['index', 'quickstart', 'concepts']],
  [
    'Use Kronaut',
    [
      'guides/channels',
      'guides/write-a-post',
      'guides/schedule',
      'guides/approvals',
      'guides/review-links',
      'guides/automate',
      'guides/results',
      'guides/roles',
    ],
  ],
  [
    'AI agents',
    [
      'agents/connect',
      'agents/workflow',
      'agents/standing-approvals',
      'agents/tools',
      'agents/troubleshooting',
    ],
  ],
  ['Networks', ['networks', ...NETWORKS.map(({ path }) => path)]],
  ['API', ['api', 'api/first-post', 'api/webhooks']],
  ['Self-hosting', ['self-hosting']],
];

function written(group: string, path: string): Page {
  const nested = `${CONTENT}/${path}/index.md`;
  const source = existsSync(join(ROOT, nested)) ? nested : `${CONTENT}/${path}.md`;
  return pageFrom({ path, group, source }, expandNetworks(readRepo(source)));
}

export function outline(): readonly Page[] {
  return WRITTEN.flatMap(([group, paths]) => {
    const pages = paths.map((path) => written(group, path));
    if (group === 'API') return [...pages, ...referencePages(group)];
    if (group === 'Self-hosting') return [...pages, ...selfHostingPages(group)];
    return pages;
  });
}
