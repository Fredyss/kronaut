import type { Route } from '@kronaut/contract';
import {
  type AccessScope,
  type Action,
  type AuthorizeInputs,
  authorize,
  type Decision,
  type DenyCode,
  type Principal,
  type Resource,
} from '@kronaut/core';
import type { Database, TenantDb } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import type { TenantTarget } from '../caller/bind.ts';
import { bindWriter } from '../caller/bind-writer.ts';
import { stopWrites } from '../caller/write-lock.ts';
import { databaseError, denyError, HttpError } from '../errors.ts';
import { issueReadScope, type ReadLedger } from '../read-scope.ts';
import type {
  RequestContext,
  RouteCall,
  RouteReply,
  SessionInfo,
  TenantUse,
  Via,
} from '../request.ts';
import { serializeCookie } from './cookies.ts';

export interface BoundCaller {
  readonly principal: Principal | null;
  readonly scopeInput: { readonly accessScope?: AccessScope };
}

export interface RequestState extends ReadLedger {
  caller: BoundCaller;
  owed: boolean;
  shared: TenantDb | null;
  sharedCheck: Promise<void> | null;
  readonly undo: (() => Promise<unknown>)[];
}

export interface ContextInput {
  readonly db: Database;
  readonly route: Route;
  readonly requestId: string;
  readonly session: SessionInfo | null;
  readonly now: Temporal.Instant;
  readonly logger: Logger;
  readonly target: TenantTarget | null;
  readonly cookies: ReadonlyMap<string, string>;
  readonly setCookies: string[];
  readonly state: RequestState;
  readonly acceptLanguage: string | null;
  readonly headers: Headers;
  readonly clientIp: string | null;
  readonly via: Via | null;
  readonly accessEmail: string | null;
  readonly dispatch: (call: RouteCall) => Promise<RouteReply>;
}

type Inputs = Omit<AuthorizeInputs, 'now'>;
type Allowed = Extract<Decision, { kind: 'allow' | 'allow_scoped' }>;

export function settle(state: RequestState, route: Route): void {
  if (state.owed) throw new Error(`route ${route.id} used the database before authorizing`);
  if (state.unusedReads > 0) {
    throw new Error(`route ${route.id} read a workspace without applying its read scope`);
  }
}

const OWED_DENIALS: ReadonlySet<DenyCode> = new Set<DenyCode>([
  'out_of_scope',
  'self_approval',
  'not_in_review_set',
]);

// The route knows neither the units, the approval nor the requester yet; the handler must settle these.
export function deniedAtEntry(decision: Decision): DenyCode | null {
  return decision.kind === 'deny' && !OWED_DENIALS.has(decision.code) ? decision.code : null;
}

export type Preauthorization = Pick<ContextInput, 'route' | 'target' | 'now'> & BoundCaller;

type Recheck = Pick<ContextInput, 'route' | 'session' | 'target' | 'now' | 'state'>;

export function preauthorize(input: Preauthorization): boolean {
  const { route: bound, principal, target, now, scopeInput } = input;
  if (bound.action === null) return false;
  if (principal === null) {
    throw new Error(`route ${bound.id} reached authorization without a principal`);
  }
  const decision = authorize(
    principal,
    bound.action,
    target === null ? null : { workspaceId: target.workspaceId },
    { now, ...scopeInput },
  );
  const denied = deniedAtEntry(decision);
  if (denied !== null) throw denyError(denied);
  // A scoped read is owed too: the handler must take a read scope and apply it.
  return decision.kind !== 'allow';
}

// The session can end and the role can change while a write waits for a lock or an outside call. So every write of a
// signed-in person binds them again inside its transaction, and what it authorizes there goes by the result. That is at
// the first use of the transaction, so slow work before it holds no lock.
async function recheckCaller(trx: TenantDb, input: Recheck, use: TenantUse): Promise<void> {
  const { session, target } = input;
  if (session === null || target?.actor.kind !== 'user') return;
  if (use === 'alone') await stopWrites(trx, session.userId);
  const { principal, accessScope } = await bindWriter(trx, target.workspaceId, session);
  replaceCaller(input, principal, accessScope);
}

export function replaceCaller(
  { route: bound, target, now, state }: Omit<Recheck, 'session'>,
  principal: Principal | null,
  accessScope: AccessScope | undefined,
): void {
  const caller = { principal, scopeInput: accessScope === undefined ? {} : { accessScope } };
  const before = state.caller;
  state.caller = caller;
  if (!preauthorize({ route: bound, target, now, ...caller })) return;
  if (!preauthorize({ route: bound, target, now, ...before })) throw denyError('out_of_scope');
}

async function inTenant<T>(
  input: ContextInput,
  fn: (trx: TenantDb) => Promise<T>,
  use: TenantUse = input.route.method === 'GET' ? 'read' : 'write',
): Promise<T> {
  const { db, route: bound, target, state } = input;
  const shared = state.shared;
  try {
    if (shared !== null) {
      if (use !== 'read') {
        state.sharedCheck ??= recheckCaller(shared, input, use);
        await state.sharedCheck;
      }
      return await fn(shared);
    }
    if (target === null) {
      throw new HttpError('internal', 'No workspace is bound to this request.');
    }
    return await db.withTenant(target.workspaceId, target.actor, async (trx) => {
      if (use !== 'read') await recheckCaller(trx, input, use);
      const result = await fn(trx);
      settle(state, bound);
      return result;
    });
  } catch (err) {
    const mapped = databaseError(err);
    if (mapped !== err) input.logger.warn({ err }, 'a database rule refused the request');
    throw mapped;
  }
}

export function createContext(input: ContextInput): RequestContext {
  const { route: bound, now, cookies, setCookies, state } = input;
  const decide = (action: Action, resource: Resource, inputs: Inputs): Allowed => {
    const { principal, scopeInput } = state.caller;
    if (principal === null) {
      throw new HttpError('internal', 'No principal is bound to this request.');
    }
    const decision = authorize(principal, action, resource, { ...scopeInput, ...inputs, now });
    if (decision.kind === 'deny') throw denyError(decision.code);
    if (decision.kind === 'require_approval') {
      throw new HttpError('approval_required', 'This action needs an approved request first.');
    }
    if (action === bound.action) state.owed = false;
    return decision;
  };
  return {
    requestId: input.requestId,
    get principal() {
      return state.caller.principal;
    },
    get accessScope() {
      return state.caller.scopeInput.accessScope;
    },
    session: input.session,
    now,
    logger: input.logger,
    ipPrefix: null,
    clientIp: input.clientIp,
    acceptLanguage: input.acceptLanguage,
    via: input.via,
    accessEmail: input.accessEmail,
    tenant: (fn, use) => inTenant(input, fn, use),
    onRollback(undo) {
      if (!bound.idempotency) throw new Error(`route ${bound.id} has no transaction to follow`);
      state.undo.push(undo);
    },
    authorize(action, resource, inputs = {}) {
      if (decide(action, resource, inputs).kind === 'allow_scoped') {
        throw new Error(`route ${bound.id} authorized ${action} without a post or a unit`);
      }
    },
    readScope(action, workspaceId) {
      const decision = decide(action, { workspaceId }, {});
      return issueReadScope(decision.kind === 'allow_scoped' ? decision.scope : null, state);
    },
    cookie(name) {
      return cookies.get(name);
    },
    setCookie(name, value, options) {
      setCookies.push(serializeCookie(name, value, options));
    },
    clearCookie(name) {
      setCookies.push(serializeCookie(name, '', { maxAgeSeconds: 0 }));
    },
    header(name) {
      return input.headers.get(name);
    },
    dispatch: input.dispatch,
  };
}
