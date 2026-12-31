import { encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../base/http/errors.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { enqueueAudienceCheck } from '../../infrastructure/jobs/audience-jobs.ts';
import { takeWindowQuota } from '../../infrastructure/quota/window-quota.ts';
import { type Asker, audienceChannels } from './summary.ts';

export const CHECK_MINUTES = 5;
const publicId = (id: string) => encodePublicId('socialAccount', id);
const WINDOW = { capacity: 1, windowSeconds: CHECK_MINUTES * 60 };

interface Queued {
  readonly channelIds: string[];
  // Channels with live posts that can't be read until they are connected again.
  readonly reconnectIds: string[];
}

// Queues a check for each channel that wasn't checked a moment ago, and answers which ones.
export async function checkNow(
  trx: TenantDb,
  providers: ProviderRegistry,
  asker: Asker,
  accountId?: string,
): Promise<Queued> {
  const { workspaceId } = asker;
  const live = (await audienceChannels(trx, providers, asker)).filter(
    ({ id, livePosts }) => livePosts > 0 && (accountId === undefined || id === accountId),
  );
  const channels = live.filter(({ readable }) => readable);
  const queued: string[] = [];
  for (const { id } of channels) {
    if (!(await takeWindowQuota(trx, { key: `account:audience_check:${id}`, ...WINDOW }))) continue;
    await enqueueAudienceCheck(trx, { workspaceId, accountId: id });
    queued.push(id);
  }
  if (channels.length > 0 && queued.length === 0) {
    throw new HttpError('rate_limited', 'These channels were checked a moment ago.', {
      retryAfterSeconds: WINDOW.windowSeconds,
    });
  }
  const reconnect = live.filter(({ readable }) => !readable).map(({ id }) => id);
  return { channelIds: queued.map(publicId), reconnectIds: reconnect.map(publicId) };
}
