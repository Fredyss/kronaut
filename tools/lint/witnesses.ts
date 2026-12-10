import { isTesting } from './structure.ts';

const DEFINED_IN = 'apps/server/src/steps/publish/evidence.ts';

const EVIDENCE_USERS: ReadonlyMap<string, string | undefined> = new Map([
  ['apps/server/src/steps/publish/task.ts', 'witnessPublishError'],
  ['apps/server/src/steps/publish/verify/verify-probe.ts', 'witnessVerifyAnswer'],
  ['apps/server/src/steps/publish/verify/verify-decision.ts', 'witnessRecordedAttempt'],
  ['apps/server/src/steps/publish/plan.ts', undefined],
  ['apps/server/src/steps/publish/verify/verify-run.ts', undefined],
]);

const MENTIONS_EVIDENCE = /evidence/i;
const NAMES_WITNESS = /\bwitness(?:PublishError|VerifyAnswer|RecordedAttempt)?\b/g;
const CASTS_TO_WITNESSED = /\bas\s+Witnessed\b|<\s*Witnessed\s*</;
const ESCAPE = /\\u/;

function misuses(file: string, source: string): boolean {
  const named = [...source.matchAll(NAMES_WITNESS)].map(([name]) => name);
  if (!EVIDENCE_USERS.has(file)) return MENTIONS_EVIDENCE.test(source) || named.length > 0;
  const own = EVIDENCE_USERS.get(file);
  return ESCAPE.test(source) || named.some((name) => name !== own);
}

export function evidenceMisuses(sources: ReadonlyMap<string, string>): string[] {
  return [...sources]
    .filter(([file]) => file !== DEFINED_IN && !isTesting(file))
    .filter(([file, source]) => misuses(file, source) || CASTS_TO_WITNESSED.test(source))
    .map(([file]) => file)
    .sort();
}
