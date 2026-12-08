import { isTesting } from './structure.ts';

const SERVER_SOURCE = /^apps\/server\/src\/.+\.ts$/;
const DISCARDED_READ =
  /^[ \t]*(?:await[ \t]+)?ctx\.authorize\(\s*'[a-z_]+:read'\s*,\s*\{([^}]*)\}\s*\);/gm;
const NARROWED = /\b(?:units|postId)\b/;

export type ScopedReadException = {
  reason: string;
  calls: readonly string[];
};

export const SCOPED_READ_EXCEPTIONS: ReadonlyMap<string, ScopedReadException> = new Map([
  [
    'apps/server/src/actors/mcp/routes.ts',
    {
      reason: 'an entry gate: every tool runs its own route, which applies the scope',
      calls: ["ctx.authorize('posts:read', { workspaceId });"],
    },
  ],
  [
    'apps/server/src/actors/standing-approvals/revoke.ts',
    {
      reason:
        'an entry gate: mayRevoke then needs the granter, the sponsor or posts:cancel on the channel',
      calls: ["ctx.authorize('channels:read', { workspaceId });"],
    },
  ],
  [
    'apps/server/src/actors/system/routes.ts',
    {
      reason: 'instance:read is not a read scope, so a restricted member is refused, never scoped',
      calls: ["ctx.authorize('instance:read', { workspaceId });"],
    },
  ],
  [
    'apps/server/src/actors/system/provider-app-routes.ts',
    {
      reason: 'instance:read is not a read scope, so a restricted member is refused, never scoped',
      calls: ["ctx.authorize('instance:read', { workspaceId });"],
    },
  ],
]);

function lineOf(source: string, index: number): number {
  return source.slice(0, index).split('\n').length;
}

function fileDiscards(file: string, source: string, allowed: ScopedReadException | undefined) {
  const calls = [...(allowed?.calls ?? [])];
  return [...source.matchAll(DISCARDED_READ)].flatMap((match) => {
    if (NARROWED.test(match[1] ?? '')) return [];
    const known = calls.indexOf(match[0].trim());
    if (known === -1) return [`${file}:${lineOf(source, match.index)}`];
    calls.splice(known, 1);
    return [];
  });
}

export function discardedScopedReads(
  sources: ReadonlyMap<string, string>,
  exceptions: ReadonlyMap<string, ScopedReadException> = SCOPED_READ_EXCEPTIONS,
): string[] {
  return [...sources]
    .flatMap(([file, source]) =>
      !SERVER_SOURCE.test(file) || isTesting(file)
        ? []
        : fileDiscards(file, source, exceptions.get(file)),
    )
    .sort();
}
