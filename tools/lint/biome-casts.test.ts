import { afterAll, describe, expect, it } from 'vitest';
import { lint, removeSandbox } from './biome-testing.ts';

afterAll(removeSandbox);

const DECLARED = 'declare const v: number;\n';

const DOUBLE_CASTS = [
  'v as unknown as string',
  'v as never as string',
  '((v as unknown)) as string',
  '<string><unknown>v',
  '<string>(v as unknown)',
  '(<unknown>v) as string',
  'v as (unknown) as string',
  '(v as Readonly<unknown>) as string',
  'v as unknown | never as string',
  '(v as unknown)! as string',
  '(v as unknown) satisfies unknown as string',
  '(String(v), v as unknown) as string',
  '(v > 0 ? (v as unknown) : 0) as string',
  '(v > 0 ? 0 : (v as never)) as string',
  '((v as unknown) ?? 0) as string',
  '(0 || (v as unknown)) as string',
  '((v as unknown) && 1) as string',
];

describe('biome cast rules', () => {
  it.each([
    ['lint/suspicious/noExplicitAny', 'apps/server/src/a.ts', 'export const a: any = 1;\n'],
    ['lint/suspicious/noExplicitAny', 'apps/web/src/a.test.ts', 'export const a = [] as any[];\n'],
    [
      'plugin/noDoubleCast',
      'packages/core/src/a.ts',
      `${DECLARED}export const s = [v as unknown as string];\n`,
    ],
    [
      'plugin/noDoubleCast',
      'apps/web/src/a.tsx',
      `${DECLARED}export const s = v as never as string;\n`,
    ],
    [
      'plugin/noDoubleCast',
      'tools/lint/a.ts',
      `${DECLARED}export const s = v as unknown as string;\n`,
    ],
  ])('reports %s for %s', (rule, path, code) => {
    const result = lint(path, code);
    expect(result.rules).toContain(rule);
    expect(result.status).not.toBe(0);
  });

  it.each(DOUBLE_CASTS)('reports the double cast %s outside tests', (cast) => {
    const result = lint('apps/server/src/a.ts', `${DECLARED}export const s = ${cast};\n`);
    expect(result.rules).toContain('plugin/noDoubleCast');
    expect(result.status).not.toBe(0);
  });

  it.each([
    ['apps/server/src/a.test.ts', `${DECLARED}export const s = v as unknown as string;\n`],
    ['apps/web/src/a.test.tsx', `${DECLARED}export const s = v as unknown as string;\n`],
    ['apps/server/src/posts/testing.ts', `${DECLARED}export const s = v as unknown as string;\n`],
    ['packages/db/src/testing/a.ts', `${DECLARED}export const s = v as unknown as string;\n`],
    ['apps/server/src/a.ts', `${DECLARED}export const u = v as unknown;\n`],
    ['apps/server/src/a.ts', `${DECLARED}export const n = v as never;\n`],
    ['apps/server/src/a.ts', `${DECLARED}export const n = [v as unknown] as const;\n`],
    ['apps/server/src/a.ts', `${DECLARED}export const n = v satisfies number;\n`],
    ['apps/server/src/a.ts', `${DECLARED}export const n = (v > 0 ? 1 : 2) as number;\n`],
    ['apps/server/src/a.ts', `${DECLARED}export const n = (v ?? 0) as number;\n`],
    ['apps/server/src/a.ts', 'export function f(x: unknown): string {\n  return String(x);\n}\n'],
  ])('allows %s', (path, code) => {
    expect(lint(path, code)).toEqual({ status: 0, rules: [] });
  });
});
