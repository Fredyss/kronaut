import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MAX_NAME_WORDS, tokenHash, WORD } from './clean-room-hash.ts';

export const DENYLIST = 'tools/lint/clean-room-denylist.json';
const SKIPPED =
  /(?:^|\/)(?:node_modules\/|pnpm-lock\.yaml$|package-lock\.json$|yarn\.lock$|[^/]+-lock\.json$)/;
const BASE = 'origin/main';

export function trackedTextFiles(root: string): Map<string, string> {
  const listed = execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    { cwd: root, encoding: 'utf8' },
  );
  const files = new Map<string, string>();
  for (const file of listed.split('\0')) {
    if (file === '' || file === DENYLIST || SKIPPED.test(file)) continue;
    const path = join(root, file);
    if (!existsSync(path)) continue;
    const bytes = readFileSync(path);
    if (!bytes.includes(0)) files.set(file, bytes.toString('utf8'));
  }
  return files;
}

export function branchMessages(root: string): Map<string, string> | undefined {
  const base = spawnSync('git', ['rev-parse', '--verify', '--quiet', BASE], { cwd: root });
  if (base.status !== 0) return undefined;
  const args = ['log', `${BASE}..HEAD`, '--format=%H%n%B%x00'];
  const log = execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  const messages = new Map<string, string>();
  for (const entry of log.split('\0')) {
    const [sha = '', ...body] = entry.trim().split('\n');
    if (sha !== '') messages.set(`commit ${sha.slice(0, 12)}`, body.join('\n'));
  }
  return messages;
}

export function cleanRoomHits(
  sources: ReadonlyMap<string, string>,
  denied: ReadonlySet<string>,
): string[] {
  const known = new Map<string, boolean>();
  const isDenied = (token: string): boolean => {
    let found = known.get(token);
    if (found === undefined) {
      found = denied.has(tokenHash(token));
      known.set(token, found);
    }
    return found;
  };
  const hits = new Set<string>();
  for (const [file, text] of sources) {
    const window: string[] = [];
    for (const [index, line] of text.normalize('NFC').toLowerCase().split('\n').entries()) {
      for (const [token] of line.matchAll(WORD)) {
        window.push(token);
        if (window.length > MAX_NAME_WORDS) window.shift();
        const ends = window.map((_, start) => window.slice(start).join(''));
        if (ends.some(isDenied)) hits.add(`${file}:${index + 1}`);
      }
    }
  }
  return [...hits];
}
