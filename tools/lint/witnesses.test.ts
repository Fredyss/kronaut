import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { serverSources } from './routes.ts';
import { WITNESSES, witnessFiles } from './witnesses.ts';

const ROOT = join(import.meta.dirname, '..', '..');

describe('evidence that nothing was sent', () => {
  it('is witnessed only in the listed files, and each listed file still does', () => {
    expect(witnessFiles(serverSources(ROOT))).toEqual([...WITNESSES.keys()].sort());
  });

  it('finds a witness call in any form and a cast to Witnessed, outside tests and evidence.ts', () => {
    const sources = new Map([
      ['apps/server/src/a.ts', "plan({ kind: 'failure', error: witness(e) }, facts);"],
      ['apps/server/src/b.ts', "import { witness as w } from './evidence.ts';"],
      ['apps/server/src/c.ts', "import * as ev from './evidence.ts';\nev.witness(e);"],
      ['apps/server/src/d.ts', 'const e = raw as Witnessed<ProviderError>;'],
      ['apps/server/src/e.ts', 'const e = <Witnessed<ProviderError>>raw;'],
      ['apps/server/src/f.ts', "import type { Witnessed } from './evidence.ts';"],
      ['apps/server/src/a.test.ts', 'witness(e);'],
      ['apps/server/src/steps/publish/evidence.ts', 'return value as Witnessed<T>;'],
    ]);
    expect(witnessFiles(sources)).toEqual([
      'apps/server/src/a.ts',
      'apps/server/src/b.ts',
      'apps/server/src/c.ts',
      'apps/server/src/d.ts',
      'apps/server/src/e.ts',
    ]);
  });
});
