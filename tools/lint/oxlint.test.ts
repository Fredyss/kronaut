import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..', '..');
const OXLINT = join(ROOT, 'node_modules', '.bin', 'oxlint');
const CHECK: string = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts.check;
const FLAGS = /oxlint ([^&]+?) &&/.exec(CHECK)?.[1]?.split(' ') ?? [];

const CASES = {
  'no-floating-promises': `async function save(): Promise<void> {}
export function onClick(): void {
  save();
}`,
  'no-misused-promises': `function onEvent(handler: () => void): void {
  handler();
}
onEvent(async () => {});`,
  'switch-exhaustiveness-check': `type Kind = 'a' | 'b';
export function label(kind: Kind): number {
  switch (kind) {
    case 'a':
      return 1;
  }
  return 0;
}`,
  'await-thenable': `export async function count(): Promise<number> {
  return await 1;
}`,
  'no-unsafe-assignment': `export const data = JSON.parse('{}');`,
  'no-unsafe-member-access': `export const name: unknown = JSON.parse('{}').name;`,
  'no-unsafe-call': `export const called: unknown = JSON.parse('{}')();`,
  'no-unsafe-return': `export function read(): string {
  return JSON.parse('"a"');
}`,
  'no-unsafe-argument': `export const length = encodeURIComponent(JSON.parse('"a"'));`,
};

function lint(code: string, files: Record<string, string> = {}, name = 'case.ts'): string {
  const dir = mkdtempSync(join(tmpdir(), 'kronaut-oxlint-'));
  mkdirSync(join(dir, 'src'));
  copyFileSync(join(ROOT, '.oxlintrc.json'), join(dir, '.oxlintrc.json'));
  for (const [file, text] of Object.entries(files)) writeFileSync(join(dir, file), text);
  writeFileSync(
    join(dir, 'tsconfig.json'),
    JSON.stringify({ compilerOptions: { strict: true, module: 'nodenext', target: 'es2024' } }),
  );
  writeFileSync(join(dir, 'src', name), code);
  const result = spawnSync(OXLINT, FLAGS, { cwd: dir, encoding: 'utf8' });
  return `${result.status}\n${result.stdout}${result.stderr}`;
}

it.each(Object.entries(CASES))('fails on a %s violation', (rule, code) => {
  const output = lint(code);
  expect(output.startsWith('1\n')).toBe(true);
  expect(output).toContain(`typescript(${rule})`);
});

it('passes a switch whose default covers the rest of a union', () => {
  const code = `type Kind = 'a' | 'b';
export function label(kind: Kind): number {
  switch (kind) {
    case 'a':
      return 1;
    default:
      return 0;
  }
}`;
  expect(lint(code).startsWith('0\n')).toBe(true);
});

it('lets a test read untyped data', () => {
  expect(lint(CASES['no-unsafe-assignment'], {}, 'case.test.ts').startsWith('0\n')).toBe(true);
});

it.each([
  [
    'a nested config',
    {
      'src/.oxlintrc.json': JSON.stringify({ rules: { 'typescript/no-floating-promises': 'off' } }),
    },
  ],
  ['an .eslintignore', { '.eslintignore': 'src/\n', 'keep.ts': 'export const keep = 1;\n' }],
])('keeps the rules on despite %s', (_name, files) => {
  const output = lint(CASES['no-floating-promises'], files);
  expect(output.startsWith('1\n')).toBe(true);
  expect(output).toContain('typescript(no-floating-promises)');
});
