import { defineRoute } from '@kronaut/contract';
import type { GrantPrincipal } from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import { preauthorize } from './context.ts';

const WORKSPACE = '00000000-0000-4000-8000-000000000001';
const SCOPE = { brandIds: [], locationIds: [], socialAccountIds: ['a'] };

const readRoute = defineRoute({
  id: 'probe.read',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/probe',
  auth: 'grant',
  action: 'posts:read',
  params: z.object({ workspaceId: z.string() }),
  response: z.object({}),
  summary: 'Probe read',
});

function grant(restricted: boolean): GrantPrincipal {
  return {
    kind: 'grant',
    grantId: 'g',
    workspaceId: WORKSPACE,
    sponsorUserId: 'u',
    sponsorRole: 'owner',
    scopes: ['posts:read'],
    restricted,
  };
}

function owed(restricted: boolean): boolean {
  return preauthorize({
    route: readRoute,
    principal: grant(restricted),
    target: { workspaceId: WORKSPACE, actor: { kind: 'grant', id: 'g' } },
    now: Temporal.Now.instant(),
    scopeInput: restricted ? { accessScope: SCOPE } : {},
  });
}

describe('preauthorize', () => {
  it('owes a scoped read to the handler, which must apply the scope', () => {
    expect(owed(true)).toBe(true);
  });

  it('settles a workspace-wide read at entry', () => {
    expect(owed(false)).toBe(false);
  });
});
