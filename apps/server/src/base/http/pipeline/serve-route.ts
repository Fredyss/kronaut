import type { Route } from '@kronaut/contract';
import type { AccessScope, Principal } from '@kronaut/core';
import { bind, type TenantTarget, tenantOf } from '../caller/bind.ts';
import { checkSameOrigin } from '../caller/same-host.ts';
import { parseInput, readLimited } from '../input.ts';
import { DEFAULT_RATE_LIMITS, limitRate } from '../rate-limit/limit.ts';
import type { SessionInfo } from '../request.ts';
import { createContext, preauthorize, type RequestState } from './context.ts';
import { parseCookies } from './cookies.ts';
import { dispatchRoute } from './dispatch.ts';
import { type Execution, execute, type Outcome } from './execute.ts';
import { executeIdempotent } from './idempotent-run.ts';
import type { Inbound, Kernel } from './pipeline.ts';
import { headersFor, respond } from './respond.ts';
import type { RouteMatch } from './router.ts';

export interface FoundRequest extends Inbound {
  readonly matched: Extract<RouteMatch, { kind: 'found' }>;
  readonly raw: Uint8Array | null;
  readonly raised: number | undefined;
}

interface Authorized extends FoundRequest {
  readonly cookies: ReadonlyMap<string, string>;
  readonly principal: Principal | null;
  readonly session: SessionInfo | null;
  readonly scopeInput: { readonly accessScope?: AccessScope };
  readonly target: TenantTarget | null;
  readonly state: RequestState;
}

interface Prepared {
  readonly request: Request;
  readonly url: URL;
  readonly requestId: string;
  readonly now: Authorized['now'];
  readonly idempotencyRetentionMs: number;
  readonly raw: Uint8Array;
  readonly target: TenantTarget | null;
  readonly setCookies: readonly string[];
  readonly execution: Execution;
}

export async function serveRoute(kernel: Kernel, req: FoundRequest): Promise<Response> {
  const { deps } = kernel;
  const { request, now, logger, matched } = req;
  const bound = matched.bound.route;
  const cookies = parseCookies(request.headers.get('cookie'));
  const candidates = await deps.authenticate(deps, {
    route: bound,
    request,
    cookies,
    now,
    logger,
    via: req.via,
  });
  const { authn, principal, accessScope, session } = await bind(
    deps.db,
    bound,
    matched.params,
    candidates,
  );
  await limitRate(
    { db: deps.db, ipKey: deps.keys.rateIp, limits: deps.rateLimits ?? DEFAULT_RATE_LIMITS },
    {
      routeId: bound.id,
      principal,
      unauthenticated: authn.kind === 'public',
      clientIp: req.clientIp,
    },
  );
  if (authn.kind === 'session') await deps.guardSession(deps.db, kernel.origin, authn.record, req);
  if (authn.kind === 'reviewer') checkSameOrigin(kernel.origin, request);
  const scopeInput = accessScope === undefined ? {} : { accessScope };
  const target = tenantOf(principal);
  const owed = preauthorize({ route: bound, principal, target, now, scopeInput });
  const state: RequestState = { owed, shared: null, unusedReads: 0 };
  const authorized = { ...req, cookies, principal, session, scopeInput, target, state };
  return await finish(kernel, await prepare(kernel, authorized));
}

async function prepare(kernel: Kernel, req: Authorized): Promise<Prepared> {
  const { request, url, matched, state } = req;
  const bound: Route = matched.bound.route;
  const raw =
    req.raw ??
    (await readLimited(request, state.owed ? kernel.maxBody : (req.raised ?? kernel.maxBody)));
  const input = parseInput({
    route: bound,
    params: matched.params,
    search: url.searchParams,
    raw,
    contentType: request.headers.get('content-type'),
  });
  const setCookies: string[] = [];
  const ctx = createContext({
    db: kernel.deps.db,
    route: bound,
    requestId: req.requestId,
    principal: req.principal,
    session: req.session,
    now: req.now,
    logger: req.logger,
    scopeInput: req.scopeInput,
    target: req.target,
    cookies: req.cookies,
    setCookies,
    state,
    acceptLanguage: request.headers.get('accept-language'),
    headers: request.headers,
    clientIp: req.clientIp,
    via: req.via,
    dispatch: (call) =>
      dispatchRoute(
        {
          reenter: kernel.reenter,
          origin: kernel.origin,
          request,
          requestId: req.requestId,
          logger: req.logger,
        },
        call,
      ),
  });
  const execution: Execution = { bound: matched.bound, input, ctx, logger: req.logger, state };
  return { ...req, raw, setCookies, execution };
}

async function finish(kernel: Kernel, prepared: Prepared): Promise<Response> {
  const { execution, setCookies } = prepared;
  const headers = headersFor(prepared.requestId, kernel.hsts);
  let outcome: Outcome;
  if (execution.bound.route.idempotency) {
    const settled = await executeIdempotent({
      db: kernel.deps.db,
      slots: kernel.slots,
      outsideCalls: kernel.outsideCalls,
      ...prepared,
    });
    if (settled.replayed) {
      headers.set('Idempotent-Replayed', 'true');
      return respond(settled.status, settled.body, headers);
    }
    outcome = settled;
  } else {
    outcome = await execute(execution);
  }

  for (const cookie of setCookies) headers.append('Set-Cookie', cookie);
  const routeHeaders: Readonly<Record<string, string | undefined>> = { ...outcome.headers };
  for (const [name, value] of Object.entries(routeHeaders)) {
    if (value !== undefined) headers.set(name, value);
  }
  return respond(outcome.status, outcome.body, headers, execution.bound.route.responseEncoding);
}
