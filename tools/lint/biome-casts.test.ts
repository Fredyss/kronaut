import { afterAll, describe, expect, it } from 'vitest';
import { lint, removeSandbox } from './biome-testing.ts';

afterAll(removeSandbox);

const DECLARED = 'declare const v: number;\n';

describe('biome cast rules', () => {
  it.each([
    ['lint/suspicious/noExplicitAny', 'apps/server/src/a.ts', 'export const a: any = 1;\n'],
    ['lint/suspicious/noExplicitAny', 'apps/web/src/a.test.ts', 'export const a = [] as any[];\n'],
    [
      'plugin/noUnknownCast',
      'apps/server/src/a.ts',
      `${DECLARED}export const s = v as unknown as string;\n`,
    ],
    [
      'plugin/noUnknownCast',
      'apps/web/src/a.tsx',
      `${DECLARED}export const s = (v as unknown) as string;\n`,
    ],
    [
      'plugin/noUnknownCast',
      'packages/core/src/a.ts',
      `${DECLARED}export const s = [v as unknown as string];\n`,
    ],
    [
      'plugin/noUnknownCast',
      'apps/server/src/a.ts',
      `${DECLARED}export const s = v as never as string;\n`,
    ],
    [
      'plugin/noUnknownCast',
      'apps/server/src/a.ts',
      `${DECLARED}export const s = (v as never) as string;\n`,
    ],
    [
      'plugin/noUnknownCast',
      'apps/server/src/a.ts',
      `${DECLARED}export const s = (v as unknown) satisfies unknown as string;\n`,
    ],
    [
      'plugin/noUnknownCast',
      'tools/lint/a.ts',
      `${DECLARED}export const s = v as unknown as string;\n`,
    ],
  ])('reports %s for %s', (rule, path, code) => {
    const result = lint(path, code);
    expect(result.rules).toContain(rule);
    expect(result.status).not.toBe(0);
  });

  it.each([
    ['apps/server/src/a.test.ts', `${DECLARED}export const s = v as unknown as string;\n`],
    ['apps/web/src/a.test.tsx', `${DECLARED}export const s = v as unknown as string;\n`],
    ['apps/server/src/posts/testing.ts', `${DECLARED}export const s = v as unknown as string;\n`],
    ['packages/db/src/testing/a.ts', `${DECLARED}export const s = v as unknown as string;\n`],
    ['apps/server/src/a.ts', `${DECLARED}export const u = v as unknown;\n`],
    ['apps/server/src/a.ts', `${DECLARED}export const n = v as never;\n`],
    ['apps/server/src/a.ts', 'export function f(x: unknown): string {\n  return String(x);\n}\n'],
  ])('allows %s', (path, code) => {
    expect(lint(path, code)).toEqual({ status: 0, rules: [] });
  });
});
