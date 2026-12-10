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

const NAME = /\bwitness\b/g;
const IMPORTED = /^import \{[^}]*\bwitness\b(?!\s+as\b)[^}]*\} from '[^']*evidence\.ts';$/;

function callArgs(text: string, open: number): string | undefined {
  let depth = 0;
  for (let at = open; at < text.length; at++) {
    if (text[at] === '(') depth++;
    if (text[at] === ')' && --depth === 0) return text.slice(open + 1, at);
  }
  return undefined;
}

function namesOwnSource(text: string, at: number, source: string): boolean {
  const end = text.indexOf('\n', at);
  const line = text.slice(text.lastIndexOf('\n', at) + 1, end === -1 ? undefined : end);
  if (IMPORTED.test(line.trim())) return true;
  const open = at + 'witness'.length;
  if (text[open] !== '(') return false;
  const args = callArgs(text, open);
  return args !== undefined && new RegExp(`,\\s*'${source}'\\s*,?\\s*$`).test(args);
}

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
    const uses = [...text.matchAll(NAME)].map((match) => match.index);
    return uses.every((at) => namesOwnSource(text, at, source)) ? [] : [file];
  });
}
