import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ENTRY_GATES, entryGateFiles } from './entry-gates.ts';
import { serverSources } from './routes.ts';

const ROOT = join(import.meta.dirname, '..', '..');

describe('read scopes passed on as an entry gate', () => {
  it('appear only in the listed files, and each listed file still has one', () => {
    expect(entryGateFiles(serverSources(ROOT))).toEqual([...ENTRY_GATES.keys()].sort());
  });

  it('finds a gate by name in any form, outside tests and the read scope itself', () => {
    const sources = new Map([
      ['apps/server/src/a.ts', "ctx.readScope('posts:read', w).entryGate();"],
      ['apps/server/src/b.ts', "const { entryGate } = ctx.readScope('posts:read', w);"],
      ['apps/server/src/c.ts', "ctx.readScope('posts:read', w)['entryGate']();"],
      ['apps/server/src/d.ts', "ctx.readScope('posts:read', w).filter();"],
      ['apps/server/src/a.test.ts', 'scope.entryGate();'],
      ['apps/server/src/base/http/read-scope.ts', 'entryGate(): void {}'],
    ]);
    expect(entryGateFiles(sources)).toEqual([
      'apps/server/src/a.ts',
      'apps/server/src/b.ts',
      'apps/server/src/c.ts',
    ]);
  });
});
