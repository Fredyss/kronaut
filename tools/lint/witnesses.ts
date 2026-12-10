import { isTesting } from './structure.ts';

const DEFINED_IN = 'apps/server/src/steps/publish/evidence.ts';

const EVIDENCE_USERS: ReadonlyMap<string, string | undefined> = new Map([
  ['apps/server/src/steps/publish/task.ts', 'witnessPublishError'],
  ['apps/server/src/steps/publish/verify/verify-probe.ts', 'witnessVerifyAnswer'],
  ['apps/server/src/steps/publish/verify/verify-decision.ts', 'witnessRecordedAttempt'],
  ['apps/server/src/steps/publish/plan.ts', 'assertWitnessed'],
  ['apps/server/src/steps/publish/verify/verify-run.ts', undefined],
]);

const MENTIONS_EVIDENCE = /evidence/i;
const NAMES_WITNESS =
  /\b(?:witness(?:PublishError|VerifyAnswer|RecordedAttempt)|assertWitnessed)\b/g;
const CASTS_TO_WITNESSED = /\bas\s+Witnessed\b|<\s*Witnessed\s*</;
const LISTED_FORBIDS =
  /\bimport\s*(?:type\s*)?\*[^;]*evidence|\bexport\s*(?:type\s*)?(?:\*|\{)|\bexport\s+default\b|\bimport\s*\(|require\s*\(|createRequire|getBuiltinModule|node:module|(?<!\\)\\[ux]/;
const ESCAPED_STRING = /['"`][^'"`\n]*(?<!\\)\\[ux][^'"`\n]*['"`]/;

function isMisuse(file: string, source: string): boolean {
  const named = [...source.matchAll(NAMES_WITNESS)].map(([name]) => name);
  if (!EVIDENCE_USERS.has(file)) {
    return MENTIONS_EVIDENCE.test(source) || named.length > 0 || ESCAPED_STRING.test(source);
  }
  const own = EVIDENCE_USERS.get(file);
  const ownMissing = own !== undefined && !named.includes(own);
  return LISTED_FORBIDS.test(source) || ownMissing || named.some((name) => name !== own);
}

export function evidenceMisuses(sources: ReadonlyMap<string, string>): string[] {
  return [...sources]
    .filter(([file]) => file !== DEFINED_IN && !isTesting(file))
    .filter(([file, source]) => isMisuse(file, source) || CASTS_TO_WITNESSED.test(source))
    .map(([file]) => file)
    .sort();
}
