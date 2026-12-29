import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { crowdedFiles, valueExports } from './exports.ts';
import { repoSources } from './suppressions.ts';

const ROOT = join(import.meta.dirname, '..', '..');

function exporting(count: number): string {
  return Array.from({ length: count }, (_, n) => `export const value${n} = ${n};`).join('\n');
}

describe('exports per file', () => {
  it('keeps every source file at 10 exported values or fewer', () => {
    const sources = repoSources(ROOT);
    expect(sources.has('apps/server/src/infrastructure/jobs/jobs.ts')).toBe(true);
    expect(crowdedFiles(sources)).toEqual([]);
  });

  it.each([
    ['a function', 'export function a() {}', 1],
    ['an async function', 'export async function a() {}', 1],
    ['a class', 'export class A {}', 1],
    ['an abstract class', 'export abstract class A {}', 1],
    ['a constant and a live binding', 'export const a = 1;\nexport let b = 2;', 2],
    ['a default export', 'export default function A() {}', 1],
    ['re-exported names', "export { a, b as c, type D } from './x.ts';", 2],
    ['a list over several lines', 'export {\n  a,\n  b,\n};', 2],
    ['a star export', "export * from './x.ts';", 1],
    ['types', 'export type A = 1;\nexport interface B {}\nexport type { C };', 0],
    ['code that is not exported', 'const a = 1;\nfunction b() {}', 0],
  ])('counts %s', (_name, source, count) => {
    expect(valueExports(source)).toBe(count);
  });

  it('flags a file over the limit and leaves one at the limit', () => {
    const sources = new Map([
      ['apps/server/src/a/crowded.ts', exporting(11)],
      ['packages/core/src/full.ts', exporting(10)],
    ]);
    expect(crowdedFiles(sources)).toEqual(['apps/server/src/a/crowded.ts (11)']);
  });

  it.each([
    'packages/core/src/index.ts',
    'packages/sdk/src/gen/client.ts',
    'packages/db/src/schema.gen.ts',
    'apps/server/src/flow/posts/testing.ts',
    'apps/server/src/flow/posts/list.test.ts',
    'tools/lint/structure.ts',
  ])('leaves out %s', (file) => {
    expect(crowdedFiles(new Map([[file, exporting(11)]]))).toEqual([]);
  });
});
