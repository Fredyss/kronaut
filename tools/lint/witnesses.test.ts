import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { serverSources } from './routes.ts';
import { evidenceMisuses } from './witnesses.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const NEXT = 'apps/server/src/steps/publish/next-state.ts';
const CHECK = 'apps/server/src/steps/publish/verify/verify-decision.ts';
const PLAN = 'apps/server/src/steps/publish/plan.ts';
const OTHER = 'apps/server/src/x.ts';
const OWN = "import { witnessSendRecord } from '../evidence.ts';\n";

function flagged(file: string, text: string): string[] {
  return evidenceMisuses(new Map([[file, text]]));
}

describe('evidence that nothing was sent', () => {
  it('is reached only by the listed files, each naming only its own witness functions', () => {
    expect(evidenceMisuses(serverSources(ROOT))).toEqual([]);
  });

  it('flags a listed file that names another witness function or hides a name in an escape', () => {
    expect(flagged(CHECK, `${OWN}witnessSendRecord(error);`)).toEqual([]);
    expect(flagged(CHECK, `${OWN}witnessBrokerAnswer(error);`)).toEqual([CHECK]);
    expect(flagged(CHECK, `${OWN}// witnessBrokerAnswer\nwitnessSendRecord(e);`)).toEqual([CHECK]);
    expect(flagged(CHECK, "import { witnessBrokerAnswer as w } from './evidence.ts';")).toEqual([
      CHECK,
    ]);
    expect(flagged(CHECK, `${OWN}witness\\u0042rokerAnswer(e);`)).toEqual([CHECK]);
    expect(flagged(PLAN, "import { witnessSendRecord } from './evidence.ts';")).toEqual([PLAN]);
    expect(flagged(CHECK, 'const e = error;')).toEqual([CHECK]);
    expect(flagged(CHECK, `${OWN}witnessSendRecord(e);\nconst re = /\\\\x/;`)).toEqual([]);
    const ns = "import * as ev from './evidence.ts';\n";
    expect(flagged(CHECK, `${OWN}${ns}ev['wit' + 'nessBrokerAnswer'](e);`)).toEqual([CHECK]);
    expect(flagged(PLAN, `${ns}Object.values(ev)[1](e);`)).toEqual([PLAN]);
    expect(flagged(PLAN, "export * from './evidence.ts';")).toEqual([PLAN]);
    expect(flagged(PLAN, "export { assertWitnessed } from './evidence.ts';")).toEqual([PLAN]);
    const assertion =
      "import { assertWitnessed } from './evidence.ts';\nassertWitnessed(v, [], true);\n";
    expect(flagged(PLAN, assertion)).toEqual([]);
    expect(flagged(PLAN, `${assertion}export { assertWitnessed };`)).toEqual([PLAN]);
    expect(
      flagged(CHECK, `${OWN}witnessSendRecord(e);\nexport { witnessSendRecord as wrap };`),
    ).toEqual([CHECK]);
    expect(flagged(CHECK, `${OWN}export default witnessSendRecord;`)).toEqual([CHECK]);
    expect(flagged(PLAN, `${assertion}import type * as ev from './evidence.ts';`)).toEqual([PLAN]);
    expect(
      flagged(
        PLAN,
        `${assertion}import { createRequire } from 'node:module';\nconst ev = createRequire(import.meta.url)('./evidence.ts');`,
      ),
    ).toEqual([PLAN]);
    expect(flagged(CHECK, `${OWN}ev['\\x77itnessBrokerAnswer'](e);`)).toEqual([CHECK]);
  });

  it('wants both witness functions where the next state is decided', () => {
    const both = "import { witnessBrokerAnswer, witnessSendRecord } from './evidence.ts';\n";
    expect(flagged(NEXT, both)).toEqual([]);
    expect(flagged(NEXT, "import { witnessSendRecord } from './evidence.ts';")).toEqual([NEXT]);
    expect(flagged(NEXT, `${both}assertWitnessed(v, [], true);`)).toEqual([NEXT]);
  });

  it('flags any other server file that reaches evidence.ts in any spelling, outside tests', () => {
    const reaches = [
      "export * from './steps/publish/evidence.ts';",
      "export * as ev from './steps/publish/evidence.ts';",
      "import * as ev from './steps/publish/evidence.ts';",
      "const ev = await import(/* x */ './steps/publish/evidence.ts');",
      "const ev = await import(new URL('./steps/publish/evidence.ts', import.meta.url).href);",
      "import { witnessBrokerAnswer as v } from './steps/publish/Evidence.ts';",
      'witnessBrokerAnswer(e);',
      'const e = raw as Witnessed<ProviderError>;',
      'const e = <Witnessed<ProviderError>>raw;',
      "import * as ev from './steps/publish/\\x65vidence.ts';",
      "import { witnessSendRecord as f } from './steps/publish/\\u0065vidence.ts';",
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
    expect(flagged('apps/server/src/x.test.ts', 'witnessBrokerAnswer(e);')).toEqual([]);
  });
});
