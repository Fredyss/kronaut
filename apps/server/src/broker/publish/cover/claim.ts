import { randomUUID } from 'node:crypto';
import type { Account, CoverInput, CoverRef } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import type { ProviderEntry } from '../../../base/providers/providers.ts';
import { isOpen } from '../../../base/workspaces/open.ts';
import { inWorkspace } from '../../../broker-steps/network/deps.ts';
import { openAccountCall } from '../../../infrastructure/credentials/provider-call.ts';
import {
  COVER_HOURS,
  COVER_TRIES,
  type CoverKey,
  type CoverRow,
  type CoverWait,
  coverRow,
  lockCover,
} from '../../../records/video-covers/covers.ts';
import type { PublishRunDeps } from '../deps.ts';
import { channelState, lockDestination } from '../lock.ts';
import type { FlagTarget } from '../record.ts';

const BLOCKED_MINUTES = 5;

export interface CoverTry {
  readonly key: CoverKey;
  readonly tryId: string;
  readonly entry: ProviderEntry;
  readonly input: CoverInput<unknown>;
  readonly flags: FlagTarget;
  readonly tries: number;
  readonly doubt: boolean;
}

function sentVideo(trx: TenantDb, key: CoverKey) {
  return trx
    .selectFrom('destination_sends')
    .select(['social_account_id', 'provider', 'send_id', 'remote_id'])
    .select([
      sql<CoverRef | null>`media #> '{0,cover}'`.as('cover'),
      sql<Date>`coalesce(settled_at, opened_at, now())`.as('live_since'),
      sql<boolean>`coalesce(opened_at, now()) > now() - make_interval(hours => ${COVER_HOURS})
        and coalesce(opened_at, now()) > coalesce((select restored_at from instance_state), '-infinity')`.as(
        'in_time',
      ),
    ])
    .where('workspace_id', '=', key.workspaceId)
    .where('destination_id', '=', key.destinationId)
    .where('position', '=', 0)
    .where('state', '=', 'confirmed')
    .executeTakeFirst();
}

type SentVideo = NonNullable<Awaited<ReturnType<typeof sentVideo>>>;

interface Allowed {
  readonly cover: CoverRow;
  readonly video: SentVideo;
}

// The checks before every public step, from the broker's own record and clock. A cancel isn't one of them: the video is
// out, and the cover belongs to it.
async function mayTry(trx: TenantDb, key: CoverKey): Promise<Allowed | CoverWait | null> {
  const dest = await lockDestination(trx, key);
  if (dest === undefined || dest.paused || !(await isOpen(trx, key.workspaceId))) return null;
  const post = await trx
    .selectFrom('posts')
    .select('deleted_at')
    .where('workspace_id', '=', key.workspaceId)
    .where('id', '=', dest.post_id)
    .executeTakeFirst();
  const cover = await lockCover(trx, key);
  const video = await sentVideo(trx, key);
  if (post?.deleted_at !== null || cover?.state !== 'waiting' || cover.ends_as !== null)
    return null;
  if (video?.in_time !== true || video.send_id !== cover.send_id) return null;
  if (cover.tries >= COVER_TRIES) return null;
  const channel = await channelState(trx, key.workspaceId, video.social_account_id);
  return channel === 'active' ? { cover, video } : channel;
}

async function wait(trx: TenantDb, key: CoverKey, waitsFor: CoverWait): Promise<null> {
  await coverRow(trx, key)
    .set({
      waits_for: waitsFor,
      next_at: sql<Date>`now() + make_interval(mins => ${BLOCKED_MINUTES})`,
    })
    .execute();
  return null;
}

function accountOf(trx: TenantDb, workspaceId: string, accountId: string) {
  return trx
    .selectFrom('social_accounts')
    .select(['id', 'provider_app_id', 'provider_account_id', 'handle'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .executeTakeFirstOrThrow();
}

async function claimIn(
  deps: PublishRunDeps,
  trx: TenantDb,
  key: CoverKey,
): Promise<CoverTry | null> {
  const allowed = await mayTry(trx, key);
  if (allowed === null) return null;
  if (typeof allowed === 'string') return await wait(trx, key, allowed);
  const { cover, video } = allowed;
  if (cover.under_way || !cover.due || video.cover === null || video.remote_id === null)
    return null;
  const entry = deps.providers.get(video.provider);
  if (entry?.runtime.setCover === undefined) return await wait(trx, key, 'app');
  const { workspaceId } = key;
  const account = await accountOf(trx, workspaceId, video.social_account_id);
  const { kind } = entry.manifest.auth;
  const call = await openAccountCall(trx, deps, { workspaceId, account, kind });
  // The app was found with the channel above, so only the sign-in can be missing.
  if (typeof call === 'string') return await wait(trx, key, 'channel');
  const tryId = randomUUID();
  await coverRow(trx, key).set({ try_id: tryId, try_at: sql<Date>`now()` }).execute();
  const opened: { account: Account } & Pick<CoverInput<unknown>, 'app' | 'credentials'> =
    call.input((value) => entry.runtime.parseCredentials(value));
  return {
    key,
    tryId,
    entry,
    input: {
      ...opened,
      remoteId: video.remote_id,
      liveSince: Temporal.Instant.fromEpochMilliseconds(video.live_since.getTime()),
      cover: video.cover,
    },
    flags: {
      workspaceId,
      accountId: account.id,
      providerAppId: account.provider_app_id,
      fence: call.fence,
      attemptId: tryId,
    },
    tries: cover.tries,
    doubt: cover.doubt,
  };
}

export function claimTry(deps: PublishRunDeps, key: CoverKey): Promise<CoverTry | null> {
  return inWorkspace(deps, key.workspaceId, (trx) => claimIn(deps, trx, key));
}

// Written before the picture goes out: a broker that dies now leaves the cover in doubt, and the try is counted.
export function beginTry(deps: PublishRunDeps, { key, tryId }: CoverTry): Promise<boolean> {
  return inWorkspace(deps, key.workspaceId, async (trx) => {
    const allowed = await mayTry(trx, key);
    if (allowed === null || typeof allowed === 'string') return false;
    const begun = await coverRow(trx, key)
      .set({ tries: sql<number>`tries + 1`, doubt: true, waits_for: 'unclear' })
      .where('try_id', '=', tryId)
      .executeTakeFirst();
    return begun.numUpdatedRows === 1n;
  });
}
