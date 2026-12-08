import { defineRoute } from '@kronaut/contract';
import type { GrantPrincipal } from '@kronaut/core';
import type { Database } from '@kronaut/db';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import { type BoundRoute, bindRoute } from '../request.ts';
import { createContext, preauthorize } from './context.ts';
import { execute } from './execute.ts';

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

const TARGET = { workspaceId: WORKSPACE, actor: { kind: 'grant', id: 'g' } } as const;
const DB = { withTenant: (_w: string, _a: unknown, fn: (trx: unknown) => unknown) => fn({}) };

function entry(restricted: boolean) {
  return {
    route: readRoute,
    principal: grant(restricted),
    target: TARGET,
    now: Temporal.Now.instant(),
    scopeInput: restricted ? { accessScope: SCOPE } : {},
  };
}

function owed(restricted: boolean): boolean {
  return preauthorize(entry(restricted));
}

function scopedContext(state = { owed: preauthorize(entry(true)), shared: null }) {
  const input = entry(true);
  return createContext({
    ...input,
    db: DB as unknown as Database,
    requestId: 'r',
    session: null,
    logger: pino({ level: 'silent' }),
    cookies: new Map(),
    setCookies: [],
    state,
    acceptLanguage: null,
    headers: new Headers(),
    via: null,
    dispatch: () => Promise.reject(new Error('no dispatch')),
  });
}

describe('preauthorize', () => {
  it('owes a scoped read to the handler, which must apply the scope', () => {
    expect(owed(true)).toBe(true);
  });

  it('settles a workspace-wide read at entry', () => {
    expect(owed(false)).toBe(false);
  });

  it('refuses a scoped read whose handler skips authorizing it', async () => {
    await expect(scopedContext().tenant(async () => 1)).rejects.toThrow(
      'route probe.read used the database before authorizing',
    );
  });

  it('lets the handler through once it authorizes the scoped read', async () => {
    const ctx = scopedContext();
    const result = await ctx.tenant(async () => {
      expect(ctx.authorize('posts:read', { workspaceId: WORKSPACE }).kind).toBe('allow_scoped');
      return 1;
    });
    expect(result).toBe(1);
  });

  it('refuses a scoped read whose handler returns without opening a transaction', async () => {
    const state = { owed: preauthorize(entry(true)), shared: null };
    const bound = bindRoute(readRoute, async () => ({ body: {} })) as unknown as BoundRoute;
    const input = { params: { workspaceId: WORKSPACE }, query: undefined, body: undefined };
    const run = { input, logger: pino({ level: 'silent' }), bound };
    await expect(execute({ ...run, ctx: scopedContext(state), state })).rejects.toThrow(
      'route probe.read used the database before authorizing',
    );
  });
});
