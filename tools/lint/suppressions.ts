import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isTesting } from './structure.ts';

const CHECKED = /\.(?:[cm]?[jt]sx?|css|jsonc?|grit)$/;
const GENERATED = /^packages\/(?:sdk\/src\/gen|i18n\/src\/paraglide[^/]*)\//;
const SELF = ['tools/lint/suppressions.ts', 'tools/lint/suppressions.test.ts'];
const EVERYWHERE =
  /biome-ignore|(?:oxlint|eslint)-disable|@ts-ignore|@ts-nocheck|fallow-ignore|jscpd:ignore|(?:istanbul|c8|v8) ignore/i;
const OUTSIDE_TESTS = /@ts-expect-error/i;

export function repoSources(root: string): Map<string, string> {
  const args = ['ls-files', '--cached', '--others', '--exclude-standard'];
  const listed = execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n');
  return new Map(
    listed
      .filter((file) => CHECKED.test(file) && !GENERATED.test(file) && !SELF.includes(file))
      .filter((file) => existsSync(join(root, file)))
      .map((file) => [file, readFileSync(join(root, file), 'utf8')]),
  );
}

export function suppressions(sources: ReadonlyMap<string, string>): string[] {
  return [...sources].flatMap(([file, source]) =>
    source.split('\n').flatMap((line, index) => {
      const banned = EVERYWHERE.test(line) || (!isTesting(file) && OUTSIDE_TESTS.test(line));
      return banned ? [`${file}:${index + 1}`] : [];
    }),
  );
}
