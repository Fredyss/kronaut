import { slugOf } from './markdown/slug.ts';
import type { Page } from './page.ts';
import { readRepo } from './repo.ts';

const SOURCE = 'docs/guides/self-hosting.md';
const PARTS: Readonly<Record<string, readonly [path: string, description: string]>> = {
  '1-requirements': ['requirements', 'What a server needs before you install Kronaut on it.'],
  '2-install': ['install', 'Get the code, create the secrets and fill in the settings.'],
  '3-cloudflare': [
    'cloudflare',
    'Reach Kronaut through a Cloudflare Tunnel and protect it with Access.',
  ],
  '4-start': ['start', 'Build and start the containers, create the owner and set up email.'],
  '5-provider-apps': ['network-apps', 'Register each network once so channels can be connected.'],
  '6-backups-upgrades-and-logs': [
    'backups',
    'Encrypted nightly backups, restores, upgrades and logs.',
  ],
  '7-troubleshooting': [
    'troubleshooting',
    'What the common startup errors mean and how to fix them.',
  ],
};

interface Section {
  readonly title: string;
  readonly markdown: string;
}

function sections(document: string): readonly Section[] {
  return document
    .split(/^## /m)
    .slice(1)
    .map((part) => {
      const end = part.indexOf('\n');
      return { title: part.slice(0, end), markdown: part.slice(end + 1).trim() };
    });
}

function partOf(title: string): readonly [path: string, description: string] {
  const part = PARTS[slugOf(title)];
  if (part === undefined) throw new Error(`${SOURCE} has a new section "${title}". Name its page.`);
  return part;
}

export function selfHostingPages(group: string): readonly Page[] {
  return sections(readRepo(SOURCE)).map(({ title, markdown }) => {
    const [path, description] = partOf(title);
    return {
      path: `self-hosting/${path}`,
      group,
      title,
      description,
      markdown: markdown.replace(/^###(#*) /gm, '##$1 '),
      source: SOURCE,
    };
  });
}

export function movedAnchors(): ReadonlyMap<string, string> {
  const moved = new Map([
    [SOURCE, '/self-hosting'],
    ['docs/guides/connect-an-agent.md', '/agents/connect'],
  ]);
  for (const { title, markdown } of sections(readRepo(SOURCE))) {
    const url = `/self-hosting/${partOf(title)[0]}`;
    moved.set(`${SOURCE}#${slugOf(title)}`, url);
    for (const [, heading = ''] of markdown.matchAll(/^#{3,} (.+)$/gm)) {
      moved.set(`${SOURCE}#${slugOf(heading)}`, `${url}#${slugOf(heading)}`);
    }
  }
  return moved;
}
