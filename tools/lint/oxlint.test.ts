import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..', '..');
const OXLINT = join(ROOT, 'node_modules', '.bin', 'oxlint');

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
};

function lint(code: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'kronaut-oxlint-'));
  writeFileSync(
    join(dir, 'tsconfig.json'),
    JSON.stringify({ compilerOptions: { strict: true, module: 'nodenext', target: 'es2024' } }),
  );
  writeFileSync(join(dir, 'case.ts'), code);
  const result = spawnSync(
    OXLINT,
    ['--type-aware', '-c', join(ROOT, '.oxlintrc.json'), join(dir, 'case.ts')],
    { cwd: dir, encoding: 'utf8' },
  );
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
