import type { Route, RouteStatus } from '@kronaut/contract';
import type { AccessScope, Action, AuthorizeInputs, Principal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { Logger } from 'pino';
import type { Temporal } from 'temporal-polyfill';
import type { z } from 'zod';
import type { OpenedWith } from '../../identity/auth/session.ts';
import type { ReadAction, ReadScope, ResourceFor } from './read-scope.ts';

type Parsed<S> = S extends z.ZodType ? z.output<S> : undefined;

export interface RouteInput<R extends Route> {
  readonly params: Parsed<R['params']>;
  readonly query: Parsed<R['query']>;
  readonly body: Parsed<R['body']>;
}

export interface SessionInfo {
  readonly sessionId: string;
  readonly userId: string;
  readonly reauthenticatedAt: Temporal.Instant;
  readonly openedWith: OpenedWith;
}

export interface CookieOptions {
  readonly maxAgeSeconds: number;
}

export interface Via {
  readonly surface: 'mcp';
  readonly tool: string;
}

export interface RouteCall {
  readonly route: Route;
  readonly params: Readonly<Record<string, string>>;
  readonly query?: Readonly<Record<string, string>>;
  readonly body?: unknown;
  readonly idempotencyKey?: string;
  readonly idempotencyRetentionMs?: number;
  readonly via?: Via;
}

export interface RouteReply {
  readonly status: number;
  readonly body: unknown;
  readonly replayed: boolean;
  readonly retryAfterSeconds?: number;
}

// 'read' is for a GET, and for what a write reads before slow work: it takes no lock, and the write itself still checks
// the caller. A GET that hands out much or writes asks for 'write'.
// 'alone' is for a write to the caller's own membership, which other writes of the same person hold shared.
export type TenantUse = 'read' | 'write' | 'alone';

export interface RequestContext {
  readonly requestId: string;
  readonly principal: Principal | null;
  readonly accessScope: AccessScope | undefined;
  readonly session: SessionInfo | null;
  readonly now: Temporal.Instant;
  readonly logger: Logger;
  readonly ipPrefix: string | null;
  readonly clientIp: string | null;
  readonly acceptLanguage: string | null;
  readonly via: Via | null;
  // The address Cloudflare Access vouched for on this request. It never replaces a session.
  readonly accessEmail: string | null;
  tenant<T>(fn: (db: TenantDb) => Promise<T>, use?: TenantUse): Promise<T>;
  // For what a rollback can't take back, such as a stored file. Only in an idempotent route, whose one transaction it follows.
  onRollback(undo: () => Promise<unknown>): void;
  readonly authorize: <A extends Action>(
    action: A,
    resource: ResourceFor<A>,
    inputs?: Omit<AuthorizeInputs, 'now'>,
  ) => void;
  readScope(action: ReadAction, workspaceId: string): ReadScope;
  cookie(name: string): string | undefined;
  setCookie(name: string, value: string, options: CookieOptions): void;
  clearCookie(name: string): void;
  header(name: string): string | null;
  dispatch(call: RouteCall): Promise<RouteReply>;
}

export interface RouteHeaders {
  readonly location?: string;
  readonly 'cache-control'?: string;
}

export interface RouteResult<R extends Route> {
  readonly status?: RouteStatus;
  readonly body: z.input<R['response']>;
  readonly headers?: RouteHeaders;
}

export type RouteHandler<R extends Route> = (
  input: RouteInput<R>,
  ctx: RequestContext,
) => Promise<RouteResult<R>>;

// Runs before the route's transaction; what it returns runs inside.
export type RoutePreparation<R extends Route> = (
  input: RouteInput<R>,
  ctx: RequestContext,
) => Promise<() => Promise<RouteResult<R>>>;

export type Challenge = string | ((origin: string, path: string) => string);

export type ErrorShape = 'api' | 'oauth';

export interface BoundRoute<R extends Route = Route> {
  readonly route: R;
  readonly handler: RouteHandler<R>;
  readonly prepare?: RoutePreparation<R>;
  readonly preparesFor?: (input: RouteInput<R>) => boolean;
  readonly sameHost?: boolean;
  readonly sameOrigin?: boolean;
  readonly challenge?: Challenge;
  readonly errorShape?: ErrorShape;
}

export interface BindOptions {
  readonly sameHost?: boolean;
  readonly sameOrigin?: boolean;
  readonly challenge?: Challenge;
  readonly errorShape?: ErrorShape;
}

export function bindRoute<R extends Route>(
  route: R,
  handler: RouteHandler<R>,
  options: BindOptions = {},
): BoundRoute<R> {
  return {
    route,
    handler,
    ...(options.sameHost === true ? { sameHost: true } : {}),
    ...(options.sameOrigin === true ? { sameOrigin: true } : {}),
    ...(options.challenge === undefined ? {} : { challenge: options.challenge }),
    ...(options.errorShape === 'oauth' ? { errorShape: 'oauth' as const } : {}),
  };
}

export function bindPreparedRoute<R extends Route>(
  route: R,
  prepare: RoutePreparation<R>,
  // An input without slow work takes no turn among the outside calls and runs in the transaction as a whole.
  preparesFor: (input: RouteInput<R>) => boolean = () => true,
): BoundRoute<R> {
  const inWorkspace = route.auth.every((mode) => mode === 'session' || mode === 'grant');
  if (!inWorkspace || !route.idempotency || route.action === null) {
    throw new Error(
      `route ${route.id}: only an idempotent session or grant route with an action is prepared`,
    );
  }
  const handler: RouteHandler<R> = async (input, ctx) => await (await prepare(input, ctx))();
  return { ...bindRoute(route, handler), prepare, preparesFor };
}
