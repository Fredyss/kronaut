import { isTesting } from './structure.ts';

const DEFINED_IN = 'apps/server/src/steps/publish/evidence.ts';

interface Witness {
  readonly name: string;
  readonly reason: string;
}

export const WITNESSES: ReadonlyMap<string, Witness> = new Map([
  [
    'apps/server/src/steps/publish/task.ts',
    { name: 'witnessPublishError', reason: 'the error a provider threw on publish' },
  ],
  [
    'apps/server/src/steps/publish/verify/verify-probe.ts',
    { name: 'witnessVerifyAnswer', reason: 'the absent answer of a verify call' },
  ],
  [
    'apps/server/src/steps/publish/verify/verify-decision.ts',
    { name: 'witnessRecordedAttempt', reason: 'an attempt read back from publish_attempts' },
  ],
]);

const NAMES_WITNESS = /\bwitness(?:PublishError|VerifyAnswer|RecordedAttempt)?\b/g;
const CASTS_TO_WITNESSED = /\bas\s+Witnessed\b|<\s*Witnessed\s*</;
const WHOLE_MODULE =
  /import\s*\*\s*as\s+\w+\s+from\s*['"][^'"]*evidence\.ts['"]|import\(\s*['"`][^'"`]*evidence\.ts/;

function names(source: string): string[] {
  return [...source.matchAll(NAMES_WITNESS)].map(([name]) => name);
}

export function witnessFiles(sources: ReadonlyMap<string, string>): string[] {
  return [...sources]
    .filter(([file]) => file !== DEFINED_IN && !isTesting(file))
    .filter(
      ([, source]) =>
        names(source).length > 0 || CASTS_TO_WITNESSED.test(source) || WHOLE_MODULE.test(source),
    )
    .map(([file]) => file)
    .sort();
}

export function misnamedWitnesses(sources: ReadonlyMap<string, string>): string[] {
  return [...WITNESSES]
    .filter(([file, { name }]) => {
      const source = sources.get(file);
      if (source === undefined) return false;
      const named = names(source);
      return (
        !named.includes(name) || named.some((other) => other !== name) || WHOLE_MODULE.test(source)
      );
    })
    .map(([file]) => file);
}
