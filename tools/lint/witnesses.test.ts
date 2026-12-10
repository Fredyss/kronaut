import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { serverSources } from './routes.ts';
import { misnamedWitnesses, WITNESSES, witnessFiles } from './witnesses.ts';

const ROOT = join(import.meta.dirname, '..', '..');

describe('evidence that nothing was sent', () => {
  it('is witnessed only in the listed files, and each listed file still does', () => {
    expect(witnessFiles(serverSources(ROOT))).toEqual([...WITNESSES.keys()].sort());
  });

  it('is witnessed in each listed file only by its own function', () => {
    expect(misnamedWitnesses(serverSources(ROOT))).toEqual([]);
  });

  it('flags a listed file that names another witness function or reaches evidence.ts whole', () => {
    const task = 'apps/server/src/steps/publish/task.ts';
    const flagged = (text: string) => misnamedWitnesses(new Map([[task, text]]));
    const own = "import { witnessPublishError } from './evidence.ts';\n";
    expect(flagged(`${own}witnessPublishError(error);`)).toEqual([]);
    expect(flagged("import { witnessPublishError as w } from './evidence.ts';\nw(e);")).toEqual([]);
    expect(flagged('const e = error;')).toEqual([task]);
    expect(flagged(`${own}witnessRecordedAttempt(error);`)).toEqual([task]);
    expect(flagged(`${own}// witnessVerifyAnswer\nwitnessPublishError(e);`)).toEqual([task]);
    expect(
      flagged(`${own}import { witnessRecordedAttempt as w } from './evidence.ts';\nw(e);`),
    ).toEqual([task]);
    expect(flagged(`${own}witness(error, 'recorded_attempt');`)).toEqual([task]);
    expect(
      flagged(`${own}import * as ev from './evidence.ts';\nev['witness' + 'RecordedAttempt'](e);`),
    ).toEqual([task]);
    expect(
      flagged(
        `${own}const ev = await import('./evidence.ts');\nev['witness' + 'Verify' + 'Answer'](e);`,
      ),
    ).toEqual([task]);
  });

  it('finds a witness call in any form and a cast to Witnessed, outside tests and evidence.ts', () => {
    const sources = new Map([
      ['apps/server/src/a.ts', "plan({ kind: 'failure', error: witness(e) }, facts);"],
      ['apps/server/src/b.ts', "import { witness as w } from './evidence.ts';"],
      ['apps/server/src/c.ts', "import * as ev from './evidence.ts';\nev.witness(e);"],
      ['apps/server/src/d.ts', 'const e = raw as Witnessed<ProviderError>;'],
      ['apps/server/src/e.ts', 'const e = <Witnessed<ProviderError>>raw;'],
      ['apps/server/src/f.ts', "import type { Witnessed } from './evidence.ts';"],
      ['apps/server/src/g.ts', "import { witnessVerifyAnswer } from './evidence.ts';"],
      ['apps/server/src/h.ts', "const ev = await import('../publish/evidence.ts');"],
      ['apps/server/src/a.test.ts', 'witness(e);'],
      ['apps/server/src/steps/publish/evidence.ts', 'return value as Witnessed<T>;'],
    ]);
    expect(witnessFiles(sources)).toEqual([
      'apps/server/src/a.ts',
      'apps/server/src/b.ts',
      'apps/server/src/c.ts',
      'apps/server/src/d.ts',
      'apps/server/src/e.ts',
      'apps/server/src/g.ts',
      'apps/server/src/h.ts',
    ]);
  });
});
