import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { isTesting } from './structure.ts';

const DEFINED_IN = 'apps/web/src/base/api/write-key.ts';
const WEB_SOURCE = /^apps\/web\/src\/.*\.tsx?$/;
const KEYS_A_WRITE = /\b(?:useWriteKeys?|writeKey|useKeyedWrite)\s*\(/g;
const RUNS_CONTRACT = /\bwriteContract\s*\(/g;
const COMMENT = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;

export function webSources(root: string): Map<string, string> {
  const args = ['ls-files', '--cached', '--others', '--exclude-standard', 'apps/web/src'];
  const listed = execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n');
  return new Map(
    listed
      .filter((file) => WEB_SOURCE.test(file) && existsSync(join(root, file)))
      .map((file) => [file, readFileSync(join(root, file), 'utf8')]),
  );
}

const count = (pattern: RegExp, text: string) =>
  text.replace(COMMENT, '').match(pattern)?.length ?? 0;

function importsValue(source: string, file: string): boolean {
  const from = new RegExp(`^import (?!type )[^;]*from '\\./${basename(file)}';`, 'm');
  return from.test(source);
}

function contractsFor(test: string, source: string, file: string): number {
  if (!isTesting(test) || dirname(test) !== dirname(file)) return 0;
  return importsValue(source, file) ? count(RUNS_CONTRACT, source) : 0;
}

export function writesWithoutContract(sources: ReadonlyMap<string, string>): string[] {
  const tests = [...sources].filter(([file]) => isTesting(file));
  return [...sources]
    .filter(([file]) => file !== DEFINED_IN && !isTesting(file))
    .filter(([file, source]) => {
      const keys = count(KEYS_A_WRITE, source);
      const proven = tests.reduce((sum, [test, text]) => sum + contractsFor(test, text, file), 0);
      return keys > 0 && proven < keys;
    })
    .map(([file]) => file)
    .sort();
}
