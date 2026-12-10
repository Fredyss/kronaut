import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { repoSources, suppressions } from './suppressions.ts';

const ROOT = join(import.meta.dirname, '..', '..');

describe('suppression comments', () => {
  it('appear nowhere in the repo', () => {
    const sources = repoSources(ROOT);
    expect(sources.has('apps/server/src/start.ts')).toBe(true);
    expect(sources.has('biome.json')).toBe(true);
    expect(suppressions(sources)).toEqual([]);
  });

  it('finds every biome and TypeScript suppression, and allows expect-error in tests', () => {
    const sources = new Map([
      ['apps/web/src/a.tsx', 'ok\n{/* biome-ignore lint/a11y/x: y */}'],
      ['apps/server/src/b.ts', '// biome-ignore-all lint/style/x: y'],
      ['packages/core/src/c.css', '/* biome-ignore-start lint/x: y */'],
      ['apps/server/src/d.ts', '// @ts-ignore'],
      ['apps/server/src/e.test.ts', '// @ts-nocheck'],
      ['apps/server/src/f.ts', '// @ts-expect-error not a test'],
      ['apps/server/src/g.test.ts', '// @ts-expect-error a type test'],
      ['apps/server/src/testing.ts', '// @ts-expect-error a test helper'],
    ]);
    expect(suppressions(sources)).toEqual([
      'apps/web/src/a.tsx:2',
      'apps/server/src/b.ts:1',
      'packages/core/src/c.css:1',
      'apps/server/src/d.ts:1',
      'apps/server/src/e.test.ts:1',
      'apps/server/src/f.ts:1',
    ]);
  });
});
