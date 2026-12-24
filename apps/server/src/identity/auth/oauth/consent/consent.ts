import type { Role } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { authorizeWrite } from '../../../../base/http/caller/authorize-write.ts';
import { HttpError } from '../../../../base/http/errors.ts';
import { pathId } from '../../../../base/http/params.ts';
import type { RequestContext } from '../../../../base/http/request.ts';
import { type AccessIds, grantAccess, grantScopes, refused } from '../../grants/input.ts';
import { checkAccess } from '../../grants/save.ts';
import { verifiedHost } from '../clients.ts';
import { storeCode } from '../codes.ts';
import { isLoopbackRedirect } from '../redirect.ts';
import type { ClientSource } from '../resolve-client.ts';
import {
  type AuthorizeParams,
  type Checker,
  checkTarget,
  clientRedirect,
  flowError,
} from './authorize-request.ts';
import { ALWAYS_GRANTED, checkedScopes, offeredScopes } from './offer.ts';

export interface ConsentDeps {
  readonly source: ClientSource;
  readonly grantKey: Uint8Array;
  readonly origin: string;
}

export interface ConsentChoice extends AuthorizeParams {
  readonly scopes: readonly string[];
  readonly resourceScope: 'workspace' | 'restricted';
  readonly access?: AccessIds | undefined;
}

interface Consenter {
  readonly workspaceId: string;
  readonly userId: string;
  readonly role: Role;
}

// Like creating an API key: owners and admins with the whole workspace, signed in (ADR-0070, ADR-0088).
function consenter(ctx: RequestContext, workspace: string): Consenter {
  const workspaceId = pathId('workspace', workspace);
  ctx.authorize('grants:manage', { workspaceId });
  const principal = ctx.principal;
  if (principal?.kind !== 'user' || ctx.session === null) {
    throw new HttpError('internal', 'The route needs a signed-in member.');
  }
  return { workspaceId, userId: principal.userId, role: principal.role };
}

function checker(deps: ConsentDeps, ctx: RequestContext, where: Checker['where']): Checker {
  return { source: deps.source, origin: deps.origin, now: ctx.now, where };
}

async function workspaceName(trx: TenantDb, workspaceId: string): Promise<string> {
  const row = await trx
    .selectFrom('workspaces')
    .select('name')
    .where('id', '=', workspaceId)
    .executeTakeFirstOrThrow();
  return row.name;
}

export async function describeRequest(
  deps: ConsentDeps,
  ctx: RequestContext,
  workspace: string,
  query: AuthorizeParams & { readonly scope?: string | undefined },
) {
  const who = consenter(ctx, workspace);
  const target = await checkTarget(checker(deps, ctx, 'query'), query, who.workspaceId);
  const flow = flowError(query);
  const name = await ctx.tenant((trx) => workspaceName(trx, who.workspaceId));
  const offered = offeredScopes(who.role);
  const { client, redirectUri } = target;
  return {
    client: {
      name: client.name,
      verifiedHost: verifiedHost(client),
    },
    redirectHost: new URL(redirectUri).host,
    loopback: isLoopbackRedirect(redirectUri),
    workspace: { id: workspace, name },
    offeredScopes: offered,
    checkedScopes: checkedScopes(offered, query.scope),
    denyUrl: clientRedirect(redirectUri, { error: 'access_denied', state: query.state }),
    errorUrl:
      flow === null ? null : clientRedirect(redirectUri, { error: flow, state: query.state }),
  };
}

// The page sends the authorize request back; every part is checked again, so a forged submit can't swap any.
export async function consent(
  deps: ConsentDeps,
  ctx: RequestContext,
  workspace: string,
  choice: ConsentChoice,
): Promise<string> {
  const who = consenter(ctx, workspace);
  const target = await checkTarget(checker(deps, ctx, 'body'), choice, who.workspaceId);
  if (flowError(choice) !== null) {
    throw refused('body.code_challenge', 'invalid_request', 'The authorize request is invalid.');
  }
  const scopes = grantScopes([ALWAYS_GRANTED, ...choice.scopes]);
  const restricted = choice.resourceScope === 'restricted';
  const access = grantAccess(restricted, choice.access);
  const code = await ctx.tenant(async (trx) => {
    await authorizeWrite(trx, ctx, 'grants:manage', who.workspaceId);
    await checkAccess(trx, who.workspaceId, access);
    return await storeCode(trx, deps.grantKey, {
      workspaceId: who.workspaceId,
      sponsorUserId: who.userId,
      oauthClientId: target.client.id,
      redirectUri: target.redirectUri,
      codeChallenge: choice.code_challenge ?? '',
      resource: target.resource,
      scopes,
      restricted,
      access,
    });
  });
  return clientRedirect(target.redirectUri, { code, state: choice.state });
}
