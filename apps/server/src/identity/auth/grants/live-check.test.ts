import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const SERVER = join(import.meta.dirname, '../../..');
const OWN_CHECK = /(revoked|paused)_at(', 'is( not)?', null| is (not )?null)/i;

// These list, end or count grants. None of them lets one act.
const NOT_ACTING = [
  'actors/onboarding/progress.ts',
  'actors/standing-approvals/confirm.ts',
  'actors/standing-approvals/connection-ended.ts',
  'actors/standing-approvals/grant.ts',
  'actors/standing-approvals/store.ts',
  'flow/posts/owner/owner.ts',
  'identity/auth/grants/confirm.ts',
  'identity/auth/grants/save.ts',
  'identity/auth/oauth/connected/connected.ts',
  'identity/auth/oauth/connected/dead-grants.ts',
  'identity/auth/oauth/grant-audit.ts',
  'identity/auth/oauth/redeem.ts',
  'policy/approval-policy/scheduling-permission/standing.ts',
  'steps/publish/stop-waiting.ts',
];

it('RES-01 asks access_grant_live whether a grant may act, never its own check', () => {
  const own = globSync('**/*.ts', { cwd: SERVER })
    .filter((file) => !file.endsWith('.test.ts') && !/(^|\/)testing(\.ts|\/)/.test(file))
    .filter((file) => {
      const source = readFileSync(join(SERVER, file), 'utf8');
      return /\baccess_grants\b/.test(source) && OWN_CHECK.test(source);
    });
  expect(own.toSorted()).toEqual(NOT_ACTING);
});
