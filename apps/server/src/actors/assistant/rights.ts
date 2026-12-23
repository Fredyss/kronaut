import { authorize, type Principal, type ScopeUnit } from '@kronaut/core';
import type { Database, TenantDb } from '@kronaut/db';
import type { Temporal } from 'temporal-polyfill';
import { scopeUnit } from '../../access/post-access/units.ts';
import { bindUser } from '../../base/http/caller/principal.ts';
import { denyError, HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { findSession, SESSION_COOKIE, sessionActive } from '../../identity/auth/session.ts';
import { knownChannels } from './context/channels.ts';
import { readOptIn } from './opt-in.ts';
import { namedChannels, namedImages, type Question } from './question.ts';

const ACTION = 'ai:generate';

export interface Member {
  readonly ctx: RequestContext;
  readonly workspaceId: string;
  readonly question: Question;
}

export interface SecondLook {
  readonly db: Database;
  readonly sessionKey: Uint8Array;
  readonly clock: () => Temporal.Instant;
}

export function assistantOff(): HttpError {
  return new HttpError('unprocessable', 'The assistant is off in this workspace.', {
    details: [{ path: 'workspace', code: 'assistant_off' }],
  });
}

async function unitsOf(trx: TenantDb, { workspaceId, question }: Member): Promise<ScopeUnit[]> {
  const channels = await knownChannels(trx, workspaceId, namedChannels(question));
  return channels.map((row) => scopeUnit(row.id, row.brand_id, row.location_id));
}

// Restricted members can't read the media library, so they can't send an image from it either.
function checkImages(principal: Principal | null, question: Question): void {
  if (principal?.kind === 'user' && !principal.restricted) return;
  if (namedImages(question).length === 0) return;
  throw new HttpError('forbidden', 'Media is not available to restricted members.');
}

async function checkOptIn(trx: TenantDb, workspaceId: string): Promise<void> {
  const optIn = await readOptIn(trx, workspaceId);
  if (optIn?.current !== true) throw assistantOff();
}

export async function checkMember(trx: TenantDb, member: Member): Promise<void> {
  const { ctx, workspaceId, question } = member;
  ctx.authorize(ACTION, { workspaceId, units: await unitsOf(trx, member) });
  checkImages(ctx.principal, question);
  await checkOptIn(trx, workspaceId);
}

// A call takes up to 90 seconds, so what the request was bound to at its start doesn't count any more.
export async function checkMemberAgain(look: SecondLook, member: Member): Promise<void> {
  const { ctx, workspaceId, question } = member;
  const now = look.clock();
  const session = await findSession(look.db, look.sessionKey, ctx.cookie(SESSION_COOKIE) ?? '');
  if (session === null || !sessionActive(session, now)) {
    throw new HttpError('unauthenticated', 'The session is invalid or has expired.');
  }
  const bound = await bindUser(look.db, workspaceId, session);
  if (bound === null) throw new HttpError('not_found', 'Not found.');
  const { principal, accessScope } = bound;
  const units = await ctx.tenant(async (trx) => {
    await checkOptIn(trx, workspaceId);
    return await unitsOf(trx, member);
  });
  const decision = authorize(
    principal,
    ACTION,
    { workspaceId, units },
    { now, ...(accessScope === undefined ? {} : { accessScope }) },
  );
  if (decision.kind === 'deny') throw denyError(decision.code);
  if (decision.kind !== 'allow') throw denyError('out_of_scope');
  checkImages(principal, question);
}
