import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { isTesting } from './structure.ts';

const DEFINED_IN = 'apps/web/src/base/api/write-key.ts';
const WEB_SOURCE = /^apps\/web\/src\/.*\.tsx?$/;
const KEYS_A_WRITE = /\b(?:useWriteKey|writeKey)\s*\(/;
const RUNS_CONTRACT = /\bwriteContract\s*\(/;

export function webSources(root: string): Map<string, string> {
  const args = ['ls-files', '--cached', '--others', '--exclude-standard', 'apps/web/src'];
  const listed = execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n');
  return new Map(
    listed
      .filter((file) => WEB_SOURCE.test(file) && existsSync(join(root, file)))
      .map((file) => [file, readFileSync(join(root, file), 'utf8')]),
  );
}

const KEYS_A_WRITE_ALL = new RegExp(KEYS_A_WRITE.source, 'g');
const RUNS_CONTRACT_ALL = new RegExp(RUNS_CONTRACT.source, 'g');

const count = (pattern: RegExp, text: string) => text.match(pattern)?.length ?? 0;

function contractsFor(test: string, source: string, file: string): number {
  if (!isTesting(test) || dirname(test) !== dirname(file)) return 0;
  if (!source.includes(`from './${basename(file)}'`)) return 0;
  return count(RUNS_CONTRACT_ALL, source);
}

export function writesWithoutContract(sources: ReadonlyMap<string, string>): string[] {
  const tests = [...sources].filter(([file]) => isTesting(file));
  return [...sources]
    .filter(([file]) => file !== DEFINED_IN && !isTesting(file))
    .filter(([file, source]) => {
      const keys = count(KEYS_A_WRITE_ALL, source);
      const proven = tests.reduce((sum, [test, text]) => sum + contractsFor(test, text, file), 0);
      return keys > 0 && proven < keys;
    })
    .map(([file]) => file)
    .sort();
}
