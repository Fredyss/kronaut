import { maskCode } from './mask-code.ts';
import { isTesting } from './structure.ts';

const SERVER_SOURCE = /^apps\/server\/src\/.+\.ts$/;
const AUTHORIZE_CALL = /\.authorize\(\s*'/g;
const RECEIVER = /[\w$.]*$/;
const PREFIX_KEYWORD = /\b(?:await|void)\s*$/;
const STATEMENT_START =
  /(?:^|[;{})]|\belse|(?:^|[\n;{}:])[ \t]*(?:case[ \t]+[^\s:][^\n;{}]*|default[ \t]*):)$/;
const STATEMENT_END = /^\s*;/;
const POST_ID_KEY = /^postId\s*(?:$|:\s*(?!undefined\b|void\b)\S)/;
const NON_EMPTY_UNITS_KEY = /^units\s*:\s*\[\s*(?!\.\.\.)[^\s\]]/;

export type ScopedReadException = {
  reason: string;
  calls: readonly string[];
};

export const SCOPED_READ_EXCEPTIONS: ReadonlyMap<string, ScopedReadException> = new Map([
  [
    'apps/server/src/actors/mcp/routes.ts',
    {
      reason: 'an entry gate: every tool runs its own route, which applies the scope',
      calls: ["ctx.authorize('posts:read', { workspaceId })"],
    },
  ],
  [
    'apps/server/src/actors/standing-approvals/revoke.ts',
    {
      reason:
        'an entry gate: mayRevoke then needs the granter, the sponsor or posts:cancel on the channel',
      calls: ["ctx.authorize('channels:read', { workspaceId })"],
    },
  ],
  [
    'apps/server/src/records/analytics/post-metrics.ts',
    {
      reason: 'postResource always returns the post id, so the decision is never allow_scoped',
      calls: ["ctx.authorize('analytics:read', await postResource(trx, workspaceId, postId))"],
    },
  ],
  [
    'apps/server/src/records/short-links/post-links.ts',
    {
      reason: 'postResource always returns the post id, so the decision is never allow_scoped',
      calls: ["ctx.authorize('posts:read', await postResource(trx, workspaceId, postId))"],
    },
  ],
  [
    'apps/server/src/actors/evergreen/routes.ts',
    {
      reason: 'readResource always returns the post id, so the decision is never allow_scoped',
      calls: ["ctx.authorize('posts:read', await readResource(trx, target))"],
    },
  ],
]);

export function readScopesIn(actionsSource: string): ReadonlySet<string> {
  const list = /READ_SCOPES = \[([^\]]*)\]/.exec(actionsSource)?.[1] ?? '';
  return new Set([...list.matchAll(/'([a-z_]+:read)'/g)].map((match) => match[1] ?? ''));
}

function lineOf(source: string, index: number): number {
  return source.slice(0, index).split('\n').length;
}

function closingParen(source: string, open: number): number {
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '(') depth += 1;
    if (source[i] === ')') depth -= 1;
    if (depth === 0) return i;
  }
  return source.length;
}

function topLevelArgs(args: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < args.length; i += 1) {
    const char = args[i] ?? '';
    if ('([{'.includes(char)) depth += 1;
    if (')]}'.includes(char)) depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(args.slice(start, i).trim());
      start = i + 1;
    }
  }
  return [...parts, args.slice(start).trim()];
}

function isDiscarded(before: string): boolean {
  let prefix = before.trimEnd();
  while (PREFIX_KEYWORD.test(prefix)) prefix = prefix.replace(PREFIX_KEYWORD, '').trimEnd();
  return STATEMENT_START.test(prefix);
}

function isNarrowed(resource: string): boolean {
  if (!resource.startsWith('{') || !resource.endsWith('}')) return false;
  const keys = topLevelArgs(resource.slice(1, -1));
  return keys.some((key) => POST_ID_KEY.test(key) || NON_EMPTY_UNITS_KEY.test(key));
}

type Call = { readonly start: number; readonly text: string };

function discardedReads(source: string, scopes: ReadonlySet<string>): Call[] {
  const code = maskCode(source);
  return [...code.matchAll(AUTHORIZE_CALL)].flatMap((match) => {
    const quote = match.index + match[0].length;
    if (!scopes.has(source.slice(quote, source.indexOf("'", quote)))) return [];
    const start = match.index - (RECEIVER.exec(code.slice(0, match.index))?.[0].length ?? 0);
    if (!isDiscarded(code.slice(0, start))) return [];
    const open = code.indexOf('(', match.index);
    const end = closingParen(code, open);
    if (!STATEMENT_END.test(code.slice(end + 1))) return [];
    const resource = topLevelArgs(code.slice(open + 1, end))[1] ?? '';
    if (isNarrowed(resource)) return [];
    return [{ start, text: source.slice(start, end + 1).replace(/\s+/g, ' ') }];
  });
}

function fileDiscards(
  file: string,
  source: string,
  scopes: ReadonlySet<string>,
  allowed: ScopedReadException | undefined,
) {
  const calls = [...(allowed?.calls ?? [])];
  return discardedReads(source, scopes).flatMap((call) => {
    const known = calls.indexOf(call.text);
    if (known === -1) return [`${file}:${lineOf(source, call.start)}`];
    calls.splice(known, 1);
    return [];
  });
}

export function discardedScopedReads(
  sources: ReadonlyMap<string, string>,
  scopes: ReadonlySet<string>,
  exceptions: ReadonlyMap<string, ScopedReadException> = SCOPED_READ_EXCEPTIONS,
): string[] {
  return [...sources]
    .flatMap(([file, source]) =>
      !SERVER_SOURCE.test(file) || isTesting(file)
        ? []
        : fileDiscards(file, source, scopes, exceptions.get(file)),
    )
    .sort();
}
