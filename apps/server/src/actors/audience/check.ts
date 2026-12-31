import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../base/http/errors.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { enqueueAudienceCheck } from '../../infrastructure/jobs/audience-jobs.ts';
import { takeWindowQuota } from '../../infrastructure/quota/window-quota.ts';
import { type Asker, audienceChannels } from './summary.ts';

export const CHECK_MINUTES = 5;
const WINDOW = { capacity: 1, windowSeconds: CHECK_MINUTES * 60 };

// Queues a check for each channel that wasn't checked a moment ago, and answers which ones.
export async function checkNow(
  trx: TenantDb,
  providers: ProviderRegistry,
  asker: Asker,
  accountId?: string,
): Promise<string[]> {
  const { workspaceId } = asker;
  const channels = (await audienceChannels(trx, providers, asker)).filter(
    ({ id, readable, livePosts }) =>
      readable && livePosts > 0 && (accountId === undefined || id === accountId),
  );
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
  return queued;
}
