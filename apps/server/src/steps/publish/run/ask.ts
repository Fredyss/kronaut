import type { MediaRef, PostTypeSpec } from '@kronaut/core';
import type { BrokerInput } from '../../../base/broker/actions.ts';
import { type Answered, LOST } from '../next-state.ts';
import type { PublishDeps } from '../task.ts';
import type { Claimed } from './claim.ts';
import { holdLease } from './lease.ts';

const IMAGE_URL_TTL_SECONDS = 3600;
const VIDEO_URL_TTL_SECONDS = 21_600;

// A network that takes no cover gets no link to one.
function filesOf(media: readonly MediaRef[], postType: PostTypeSpec) {
  const takesCover = postType.media.video?.cover !== undefined;
  return media.flatMap((ref) => (takesCover && ref.cover !== undefined ? [ref, ref.cover] : [ref]));
}

// The broker checks each link against the file it stands for. A file that isn't there any more gets none.
async function signedLinks(
  deps: PublishDeps,
  { job, media, postType }: Claimed,
): Promise<BrokerInput<'publish.run'>['media']> {
  const links: { id: string; url: string }[] = [];
  for (const { id, mime } of filesOf(media, postType)) {
    const ttl = mime.startsWith('video/') ? VIDEO_URL_TTL_SECONDS : IMAGE_URL_TTL_SECONDS;
    try {
      links.push({ id, url: await deps.media.signedUrl(job.workspaceId, id, ttl) });
    } catch (err) {
      deps.logger.warn({ err, destinationId: job.id, mediaId: id }, 'media has no signed link');
    }
  }
  return links;
}

export async function askToPublish(
  deps: PublishDeps,
  claimed: Claimed,
  stopping: AbortSignal | undefined,
): Promise<Answered> {
  const { job, consent } = claimed;
  const lease = holdLease(deps, claimed);
  try {
    const input = {
      workspaceId: job.workspaceId,
      destinationId: job.id,
      attemptId: claimed.attemptId,
      position: claimed.position,
      afterRefresh: claimed.afterRefresh,
      ...(consent === undefined ? {} : { consent }),
      media: await signedLinks(deps, claimed),
    };
    const gone = stopping === undefined ? lease.lost : AbortSignal.any([lease.lost, stopping]);
    const outcome = await deps.broker.call('publish.run', input, gone);
    if (outcome.kind === 'answer') return outcome.answer;
    if (outcome.kind === 'refused') {
      const { reason } = outcome;
      deps.logger.error({ destinationId: job.id, reason }, 'the broker refused to publish');
    }
    return outcome.kind === 'not_started' ? { kind: 'not_started' } : LOST;
  } finally {
    await lease.stop();
  }
}
