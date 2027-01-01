import { defineRoute } from '@kronaut/contract';
import type { GrantPrincipal } from '@kronaut/core';
import type { Database } from '@kronaut/db';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import type { NarrowedResource } from '../read-scope.ts';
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

function fresh(restricted: boolean) {
  const { principal, scopeInput } = entry(restricted);
  return {
    caller: { principal, scopeInput },
    owed: owed(restricted),
    shared: null,
    sharedCheck: null,
    unusedReads: 0,
    undo: [],
  };
}

function scopedContext(state = fresh(true)) {
  return context(true, state);
}

function context(restricted: boolean, state = fresh(restricted)) {
  const { route, target, now } = entry(restricted);
  return createContext({
    ...{ route, target, now },
    db: DB as unknown as Database,
    requestId: 'r',
    session: null,
    logger: pino({ level: 'silent' }),
    cookies: new Map(),
    setCookies: [],
    state,
    acceptLanguage: null,
    accessEmail: null,
    headers: new Headers(),
    clientIp: null,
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

  it('lets the handler through once it applies the read scope', async () => {
    const ctx = scopedContext();
    const result = await ctx.tenant(async () => {
      expect(ctx.readScope('posts:read', WORKSPACE).filter()).toEqual(SCOPE);
      return 1;
    });
    expect(result).toBe(1);
  });

  it('refuses a read scope the handler takes but never applies', async () => {
    const ctx = scopedContext();
    const run = ctx.tenant(async () => {
      ctx.readScope('posts:read', WORKSPACE);
      return 1;
    });
    await expect(run).rejects.toThrow(
      'route probe.read read a workspace without applying its read scope',
    );
  });

  it('counts each read scope once, so using one twice does not cover another', async () => {
    const ctx = scopedContext();
    const run = ctx.tenant(async () => {
      const used = ctx.readScope('posts:read', WORKSPACE);
      ctx.readScope('posts:read', WORKSPACE);
      used.filter();
      used.entryGate();
      return 1;
    });
    await expect(run).rejects.toThrow('without applying its read scope');
  });

  it('refuses through the handler error only when the read is scoped', () => {
    const refused = new Error('refused');
    expect(() =>
      scopedContext()
        .readScope('posts:read', WORKSPACE)
        .refuse(() => refused),
    ).toThrow(refused);
    const whole = context(false).readScope('posts:read', WORKSPACE);
    expect(() => whole.refuse(() => refused)).not.toThrow();
    expect(context(false).readScope('posts:read', WORKSPACE).filter()).toBeNull();
  });

  it('fails an authorize that would have returned a scope to drop', () => {
    const workspaceOnly = { workspaceId: WORKSPACE } as unknown as NarrowedResource;
    expect(() => scopedContext().authorize('posts:read', workspaceOnly)).toThrow(
      'route probe.read authorized posts:read without a post or a unit',
    );
  });

  it('refuses a scoped read whose handler returns without opening a transaction', async () => {
    const state = fresh(true);
    const bound = bindRoute(readRoute, async () => ({ body: {} })) as unknown as BoundRoute;
    const input = { params: { workspaceId: WORKSPACE }, query: undefined, body: undefined };
    const run = { input, logger: pino({ level: 'silent' }), bound };
    await expect(execute({ ...run, ctx: scopedContext(state), state })).rejects.toThrow(
      'route probe.read used the database before authorizing',
    );
  });
});

describe('what has to follow a rollback', () => {
  it('is refused on a route without the one transaction of a repeatable write', () => {
    expect(() => context(false).onRollback(async () => undefined)).toThrow(
      'route probe.read has no transaction to follow',
    );
  });
});

describe('a handler that returns without applying its read scope', () => {
  it('fails at settle even when it opened no transaction', async () => {
    const state = fresh(false);
    const ctx = context(false, state);
    const handler = async () => {
      ctx.readScope('posts:read', WORKSPACE);
      return { body: {} };
    };
    const bound = bindRoute(readRoute, handler) as unknown as BoundRoute;
    const input = { params: { workspaceId: WORKSPACE }, query: undefined, body: undefined };
    const run = { input, logger: pino({ level: 'silent' }), bound, ctx, state };
    await expect(execute(run)).rejects.toThrow('without applying its read scope');
  });
});
