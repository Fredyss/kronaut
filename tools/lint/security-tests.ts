import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const CATALOGUE_ID = /^ *- (?:\*\*[^*]+\*\* )?`([A-Z]+-\d{2}) [a-z0-9_]+`/gm;
const TEST_FILES = ['*.test.ts', '*.test.tsx', 'packages/db/test/*.sql'];
const ID = /\b[A-Z]+-\d{2}\b/g;
const TS_TITLE =
  /^\s*(?:it|test|describe)(?:\.(?!(?:skip|todo)\b)\w+)*(?:\((?!['"`])[^\n]*\)|\(\[[\s\S]*?^\s*\](?: as const)?\))?\(\s*(?:'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`)/gm;
const COMMENTS = /^[ \t]*(?:\/\*[\s\S]*?\*\/|--.*$)/gm;
const SQL_LABEL = /\bpg_temp\.must(?:_fail)?\(\s*'((?:[^']|'')*)'/g;

const WAITING: ReadonlyMap<string, string> = new Map([
  ['INJ-01', 'https://github.com/Fredyss/kronaut/pull/345'],
  ['TEN-03', 'https://github.com/Fredyss/kronaut/issues/358'],
]);

export function catalogueIds(markdown: string): string[] {
  return [...markdown.matchAll(CATALOGUE_ID)].flatMap((match) => match[1] ?? []);
}

export function testSources(root: string): Map<string, string> {
  const args = ['ls-files', '--cached', '--others', '--exclude-standard', '--', ...TEST_FILES];
  const listed = execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n');
  return new Map(
    listed
      .filter((file) => file !== '' && existsSync(join(root, file)))
      .map((file) => [file, readFileSync(join(root, file), 'utf8')]),
  );
}

export function namedIds(file: string, source: string): string[] {
  const titles = [
    ...source.replace(COMMENTS, '').matchAll(file.endsWith('.sql') ? SQL_LABEL : TS_TITLE),
  ];
  return titles.flatMap(([, ...title]) => title.join('').match(ID) ?? []);
}

export interface Uncovered {
  readonly missing: readonly string[];
  readonly doneWaiting: readonly string[];
  readonly unknown: readonly string[];
}

export function uncovered(
  ids: readonly string[],
  sources: ReadonlyMap<string, string>,
  waiting: ReadonlyMap<string, string> = WAITING,
): Uncovered {
  const named = new Set([...sources].flatMap(([file, source]) => namedIds(file, source)));
  return {
    missing: ids.filter((id) => !named.has(id) && !waiting.has(id)),
    doneWaiting: [...waiting.keys()].filter((id) => named.has(id)),
    unknown: [...waiting.keys()].filter((id) => !ids.includes(id)),
  };
}
