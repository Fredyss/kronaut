import { isTesting } from './structure.ts';

const DEFINED_IN = 'apps/server/src/steps/publish/evidence.ts';

const EVIDENCE_USERS: ReadonlyMap<string, readonly string[]> = new Map([
  ['apps/server/src/steps/publish/next-state.ts', ['witnessBrokerAnswer', 'witnessSendRecord']],
  ['apps/server/src/steps/publish/verify/verify-decision.ts', ['witnessSendRecord']],
  ['apps/server/src/steps/publish/plan.ts', ['assertWitnessed']],
]);

const MENTIONS_EVIDENCE = /evidence/i;
const NAMES_WITNESS = /\b(?:witness(?:BrokerAnswer|SendRecord)|assertWitnessed)\b/g;
const CASTS_TO_WITNESSED = /\bas\s+Witnessed\b|<\s*Witnessed\s*</;
const LISTED_FORBIDS =
  /\bimport\s*(?:type\s*)?\*[^;]*evidence|\bexport\s*(?:type\s*)?(?:\*|\{)|\bexport\s+default\b|\bimport\s*\(|require\s*\(|createRequire|getBuiltinModule|node:module|(?<!\\)\\[ux]/;
const ESCAPED_STRING = /['"`][^'"`\n]*(?<!\\)\\[ux][^'"`\n]*['"`]/;

function isMisuse(file: string, source: string): boolean {
  const named = [...source.matchAll(NAMES_WITNESS)].map(([name]) => name);
  const own = EVIDENCE_USERS.get(file);
  if (own === undefined) {
    return MENTIONS_EVIDENCE.test(source) || named.length > 0 || ESCAPED_STRING.test(source);
  }
  const ownMissing = own.some((name) => !named.includes(name));
  return LISTED_FORBIDS.test(source) || ownMissing || named.some((name) => !own.includes(name));
}

export function evidenceMisuses(sources: ReadonlyMap<string, string>): string[] {
  return [...sources]
    .filter(([file]) => file !== DEFINED_IN && !isTesting(file))
    .filter(([file, source]) => isMisuse(file, source) || CASTS_TO_WITNESSED.test(source))
    .map(([file]) => file)
    .sort();
}
