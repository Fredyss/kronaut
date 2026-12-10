import { isTesting } from './structure.ts';

const DEFINED_IN = 'apps/server/src/steps/publish/evidence.ts';

export const WITNESSES: ReadonlyMap<string, string> = new Map([
  ['apps/server/src/steps/publish/task.ts', 'the error a provider threw on publish'],
  ['apps/server/src/steps/publish/verify/verify-probe.ts', 'the absent answer of a verify call'],
  [
    'apps/server/src/steps/publish/verify/verify-decision.ts',
    'an attempt read back from publish_attempts',
  ],
]);

const CALLS_WITNESS = /\bwitness\b/;
const CASTS_TO_WITNESSED = /\bas\s+Witnessed\b|<\s*Witnessed\s*</;

export function witnessFiles(sources: ReadonlyMap<string, string>): string[] {
  return [...sources]
    .filter(([file]) => file !== DEFINED_IN && !isTesting(file))
    .filter(([, source]) => CALLS_WITNESS.test(source) || CASTS_TO_WITNESSED.test(source))
    .map(([file]) => file)
    .sort();
}
