import { isTesting } from './structure.ts';

const DEFINED_IN = 'apps/server/src/steps/publish/evidence.ts';

interface Witness {
  readonly source: 'publish_error' | 'verify_answer' | 'recorded_attempt';
  readonly reason: string;
}

export const WITNESSES: ReadonlyMap<string, Witness> = new Map([
  [
    'apps/server/src/steps/publish/task.ts',
    { source: 'publish_error', reason: 'the error a provider threw on publish' },
  ],
  [
    'apps/server/src/steps/publish/verify/verify-probe.ts',
    { source: 'verify_answer', reason: 'the absent answer of a verify call' },
  ],
  [
    'apps/server/src/steps/publish/verify/verify-decision.ts',
    { source: 'recorded_attempt', reason: 'an attempt read back from publish_attempts' },
  ],
]);

const SOURCE_LITERAL = /'(publish_error|verify_answer|recorded_attempt)'/g;
const WITNESS_CALL = /\bwitness\(/g;

const CALLS_WITNESS = /\bwitness\b/;
const CASTS_TO_WITNESSED = /\bas\s+Witnessed\b|<\s*Witnessed\s*</;

export function witnessFiles(sources: ReadonlyMap<string, string>): string[] {
  return [...sources]
    .filter(([file]) => file !== DEFINED_IN && !isTesting(file))
    .filter(([, source]) => CALLS_WITNESS.test(source) || CASTS_TO_WITNESSED.test(source))
    .map(([file]) => file)
    .sort();
}

export function misnamedWitnesses(sources: ReadonlyMap<string, string>): string[] {
  return [...WITNESSES].flatMap(([file, { source }]) => {
    const text = sources.get(file);
    if (text === undefined) return [];
    const named = [...text.matchAll(SOURCE_LITERAL)].map((match) => match[1]);
    const calls = text.match(WITNESS_CALL)?.length ?? 0;
    return named.some((name) => name !== source) || named.length < calls ? [file] : [];
  });
}
