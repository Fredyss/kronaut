import { isTesting } from './structure.ts';

const DEFINED_IN = 'apps/server/src/base/http/read-scope.ts';

export const ENTRY_GATES: ReadonlyMap<string, string> = new Map([
  [
    'apps/server/src/actors/mcp/routes.ts',
    'every tool runs its own route, which applies the scope',
  ],
  [
    'apps/server/src/actors/review-links/reviewer/routes.ts',
    'a reviewer reads its own link here; every post it reaches is in principal.postIds',
  ],
  [
    'apps/server/src/actors/review-links/revoke.ts',
    'mayRevoke then needs the creator or review_links:create on every post in the set',
  ],
  [
    'apps/server/src/actors/standing-approvals/revoke.ts',
    'mayRevoke then needs the granter, the sponsor or posts:cancel on the channel',
  ],
]);

export function entryGateFiles(sources: ReadonlyMap<string, string>): string[] {
  return [...sources]
    .filter(([file]) => file !== DEFINED_IN && !isTesting(file))
    .filter(([, source]) => /\bentryGate\b/.test(source))
    .map(([file]) => file)
    .sort();
}
