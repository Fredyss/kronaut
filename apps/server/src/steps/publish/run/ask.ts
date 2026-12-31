import type { MediaRef, PostTypeSpec } from '@kronaut/core';
import type { BrokerInput } from '../../../base/broker/actions.ts';
import { takesCover } from '../../../base/providers/channel-rules.ts';
import {
  checkOriginals,
  type FileState,
} from '../../../records/original-availability/stored-files.ts';
import { type Answered, LOST, type NoAnswer, type RunAnswer } from '../next-state.ts';
import type { PublishDeps } from '../task.ts';
import type { Claimed } from './claim.ts';
import { holdLease } from './lease.ts';

type Links = BrokerInput<'publish.run'>['media'];

const IMAGE_URL_TTL_SECONDS = 3600;
const VIDEO_URL_TTL_SECONDS = 21_600;
const NOT_STARTED: NoAnswer = { kind: 'not_started' };

// A network that takes no cover doesn't get one, so its file doesn't matter there.
function filesOf(media: readonly MediaRef[], postType: PostTypeSpec) {
  const covers = takesCover(postType);
  return media.flatMap((ref) => (covers && ref.cover !== undefined ? [ref, ref.cover] : [ref]));
}

// The broker checks each link against the file it stands for.
async function signedLinks(deps: PublishDeps, { job, media, postType }: Claimed): Promise<Links> {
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

async function askBroker(
  deps: PublishDeps,
  claimed: Claimed,
  media: Links,
  gone: AbortSignal,
): Promise<RunAnswer | NoAnswer> {
  const { job, consent } = claimed;
  const input = {
    workspaceId: job.workspaceId,
    destinationId: job.id,
    attemptId: claimed.attemptId,
    position: claimed.position,
    afterRefresh: claimed.afterRefresh,
    ...(consent === undefined ? {} : { consent }),
    media,
  };
  const outcome = await deps.broker.call('publish.run', input, gone);
  if (outcome.kind === 'answer') return outcome.answer;
  if (outcome.kind === 'refused') {
    const { reason } = outcome;
    deps.logger.error({ destinationId: job.id, reason }, 'the broker refused to publish');
  }
  return outcome.kind === 'not_started' ? NOT_STARTED : LOST;
}

// Null when the files couldn't be compared at all, which says nothing about them.
async function checkFiles(
  deps: PublishDeps,
  { job, media, postType }: Claimed,
  gone: AbortSignal,
): Promise<FileState | null> {
  const mediaIds = filesOf(media, postType).map(({ id }) => id);
  try {
    return await checkOriginals(deps, { workspaceId: job.workspaceId, mediaIds }, gone);
  } catch (err) {
    if (!gone.aborted) {
      deps.logger.warn({ err, destinationId: job.id }, 'the files of a post were not checked');
    }
    return null;
  }
}

async function askWithFiles(
  deps: PublishDeps,
  claimed: Claimed,
  gone: AbortSignal,
): Promise<Answered> {
  const state = await checkFiles(deps, claimed, gone);
  if (state === null) return NOT_STARTED;
  if (state !== 'good') return { kind: 'file', state };
  const answer = await askBroker(deps, claimed, await signedLinks(deps, claimed), gone);
  if (answer.kind !== 'no_file') return answer;
  const about = { destinationId: claimed.job.id };
  deps.logger.warn(about, 'the broker could not use a file that was good in the app');
  // Gone since the check, or the broker can't read it, so it is no worse than one that was away at the check.
  return { kind: 'file', state: 'away' };
}

async function ask(deps: PublishDeps, claimed: Claimed, gone: AbortSignal): Promise<Answered> {
  if (!claimed.mayBeUploaded) return await askWithFiles(deps, claimed, gone);
  // The network may have the files already, and then it doesn't matter what became of them here. Should it need one
  // again, the broker says so.
  const answer = await askBroker(deps, claimed, [], gone);
  return answer.kind === 'no_file' ? await askWithFiles(deps, claimed, gone) : answer;
}

export async function askToPublish(
  deps: PublishDeps,
  claimed: Claimed,
  stopping: AbortSignal | undefined,
): Promise<Answered> {
  const lease = holdLease(deps, claimed);
  try {
    const gone = stopping === undefined ? lease.lost : AbortSignal.any([lease.lost, stopping]);
    return await ask(deps, claimed, gone);
  } finally {
    await lease.stop();
  }
}
