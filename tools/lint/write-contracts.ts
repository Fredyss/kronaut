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

function provesContract(test: string, source: string, file: string): boolean {
  if (!isTesting(test) || dirname(test) !== dirname(file) || !RUNS_CONTRACT.test(source)) {
    return false;
  }
  return source.includes(`from './${basename(file)}'`);
}

export function writesWithoutContract(sources: ReadonlyMap<string, string>): string[] {
  const tests = [...sources].filter(([file]) => isTesting(file));
  return [...sources]
    .filter(
      ([file, source]) => file !== DEFINED_IN && !isTesting(file) && KEYS_A_WRITE.test(source),
    )
    .filter(([file]) => !tests.some(([test, source]) => provesContract(test, source, file)))
    .map(([file]) => file)
    .sort();
}
