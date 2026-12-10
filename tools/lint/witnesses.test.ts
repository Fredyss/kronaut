import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { serverSources } from './routes.ts';
import { misnamedWitnesses, WITNESSES, witnessFiles } from './witnesses.ts';

const ROOT = join(import.meta.dirname, '..', '..');

describe('evidence that nothing was sent', () => {
  it('is witnessed only in the listed files, and each listed file still does', () => {
    expect(witnessFiles(serverSources(ROOT))).toEqual([...WITNESSES.keys()].sort());
  });

  it('is witnessed in each listed file only as the source listed for it', () => {
    expect(misnamedWitnesses(serverSources(ROOT))).toEqual([]);
  });

  it('flags a listed file that names another source or passes a source that is not a literal', () => {
    const task = 'apps/server/src/steps/publish/task.ts';
    const flagged = (text: string) => misnamedWitnesses(new Map([[task, text]]));
    expect(flagged("witness(error, 'publish_error');")).toEqual([]);
    expect(flagged("witness(error, 'recorded_attempt');")).toEqual([task]);
    expect(flagged('witness(error, source);')).toEqual([task]);
    expect(flagged("witness(a, 'publish_error');\nwitness(b, kind);")).toEqual([task]);
    expect(
      flagged(
        "import { type Witnessed, witness } from './evidence.ts';\nwitness(\n  toFailure(err, run.effect()).error,\n  'publish_error',\n);",
      ),
    ).toEqual([]);
    const s = 'const s = row.source;\n';
    expect(flagged(`${s}witness(error, s);\nif (x === 'publish_error') {}`)).toEqual([task]);
    expect(flagged(`${s}// 'publish_error'\nwitness(error, s);`)).toEqual([task]);
    expect(flagged("import { witness as w } from './evidence.ts';\nw(error, s);")).toEqual([task]);
    expect(flagged('witness.call(undefined, error, s);')).toEqual([task]);
    expect(flagged('const f = witness;\nf(error, s);')).toEqual([task]);
    expect(flagged("witness(error, ('recorded' + '_attempt') as Source);")).toEqual([task]);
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
