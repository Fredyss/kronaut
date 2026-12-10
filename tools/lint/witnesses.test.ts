import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { serverSources } from './routes.ts';
import { evidenceMisuses } from './witnesses.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const TASK = 'apps/server/src/steps/publish/task.ts';
const PLAN = 'apps/server/src/steps/publish/plan.ts';
const OTHER = 'apps/server/src/x.ts';
const OWN = "import { witnessPublishError } from './evidence.ts';\n";

function flagged(file: string, text: string): string[] {
  return evidenceMisuses(new Map([[file, text]]));
}

describe('evidence that nothing was sent', () => {
  it('is reached only by the listed files, each naming only its own witness function', () => {
    expect(evidenceMisuses(serverSources(ROOT))).toEqual([]);
  });

  it('flags a listed file that names another witness function or hides a name in an escape', () => {
    expect(flagged(TASK, `${OWN}witnessPublishError(error);`)).toEqual([]);
    expect(flagged(TASK, `${OWN}witnessRecordedAttempt(error);`)).toEqual([TASK]);
    expect(flagged(TASK, `${OWN}// witnessVerifyAnswer\nwitnessPublishError(e);`)).toEqual([TASK]);
    expect(flagged(TASK, "import { witnessRecordedAttempt as w } from './evidence.ts';")).toEqual([
      TASK,
    ]);
    expect(flagged(TASK, `${OWN}witness\\u0052ecordedAttempt(e);`)).toEqual([TASK]);
    expect(flagged(PLAN, "import { witnessPublishError } from './evidence.ts';")).toEqual([PLAN]);
    expect(flagged(TASK, 'const e = error;')).toEqual([TASK]);
    expect(flagged(TASK, `${OWN}witnessPublishError(e);\nconst re = /\\\\x/;`)).toEqual([]);
    const ns = "import * as ev from './evidence.ts';\n";
    expect(flagged(TASK, `${OWN}${ns}ev['wit' + 'nessRecordedAttempt'](e);`)).toEqual([TASK]);
    expect(flagged(PLAN, `${ns}Object.values(ev)[1](e);`)).toEqual([PLAN]);
    expect(flagged(PLAN, "export * from './evidence.ts';")).toEqual([PLAN]);
    expect(flagged(PLAN, "export { assertWitnessed } from './evidence.ts';")).toEqual([PLAN]);
    const assertion =
      "import { assertWitnessed } from './evidence.ts';\nassertWitnessed(v, [], true);\n";
    expect(flagged(PLAN, assertion)).toEqual([]);
    expect(flagged(PLAN, `${assertion}export { assertWitnessed };`)).toEqual([PLAN]);
    expect(
      flagged(TASK, `${OWN}witnessPublishError(e);\nexport { witnessPublishError as wrap };`),
    ).toEqual([TASK]);
    expect(flagged(TASK, `${OWN}export default witnessPublishError;`)).toEqual([TASK]);
    expect(flagged(PLAN, `${assertion}import type * as ev from './evidence.ts';`)).toEqual([PLAN]);
    expect(
      flagged(
        PLAN,
        `${assertion}import { createRequire } from 'node:module';\nconst ev = createRequire(import.meta.url)('./evidence.ts');`,
      ),
    ).toEqual([PLAN]);
    expect(flagged(TASK, `${OWN}ev['\\x77itnessRecordedAttempt'](e);`)).toEqual([TASK]);
  });

  it('flags any other server file that reaches evidence.ts in any spelling, outside tests', () => {
    const reaches = [
      "export * from './steps/publish/evidence.ts';",
      "export * as ev from './steps/publish/evidence.ts';",
      "import * as ev from './steps/publish/evidence.ts';",
      "const ev = await import(/* x */ './steps/publish/evidence.ts');",
      "const ev = await import(new URL('./steps/publish/evidence.ts', import.meta.url).href);",
      "import { witnessVerifyAnswer as v } from './steps/publish/Evidence.ts';",
      'witnessRecordedAttempt(e);',
      'const e = raw as Witnessed<ProviderError>;',
      'const e = <Witnessed<ProviderError>>raw;',
      "import * as ev from './steps/publish/\\x65vidence.ts';",
      "import { witnessPublishError as f } from './steps/publish/\\u0065vidence.ts';",
      "const ev = createRequire(import.meta.url)('./steps/publish/\\x65vidence.ts');",
      "import * as ev from './steps/publish/\\x65vidence\\x2ets';",
      "log('loading\\u2026');",
    ];
    for (const text of reaches) expect(flagged(OTHER, text)).toEqual([OTHER]);
    expect(flagged(OTHER, 'assertWitnessed(v, [], true);')).toEqual([OTHER]);
    expect(flagged(OTHER, 'const plain = 1;')).toEqual([]);
    expect(flagged(OTHER, "const p = 'C:\\\\xampp\\\\app.js';")).toEqual([]);
    expect(flagged(OTHER, "log('the witness of a click');")).toEqual([]);
    expect(flagged(OTHER, 'const SECRET = /^[\\x21-\\x7e]+$/;')).toEqual([]);
    expect(flagged('apps/server/src/x.test.ts', 'witnessRecordedAttempt(e);')).toEqual([]);
  });
});
