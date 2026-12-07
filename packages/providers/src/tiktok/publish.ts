import {
  isProviderFailure,
  type MediaRef,
  ProviderFailure,
  type PublishContext,
  type PublishInput,
  type PublishOutcome,
  type VerifyOutcome,
} from '@kronaut/core';
import * as z from 'zod';
import { permanent } from '../_kit/meta-graph.ts';
import { checkVideoFile, planOf } from '../_kit/meta-input.ts';
import { beginPublicSend } from '../_kit/public-send.ts';
import { planChunks } from './chunks.ts';
import { readCreator } from './creator.ts';
import { type TiktokSettings, tiktokManifest, tiktokPolling } from './manifest.ts';
import type { TiktokCredentials } from './oauth.ts';
import { consentOf, postInfo } from './post-info.ts';
import { failedPublish, fetchStatus, type PublishStatus, RETRYABLE_REASON } from './status.ts';
import { initUpload, publishId, sendChunks } from './upload.ts';

type Input = PublishInput<TiktokCredentials, TiktokSettings>;

const tiktokState = z.object({
  publishId: publishId.optional(),
  sentAt: z.iso.datetime().optional(),
});

const pending: PublishOutcome = { kind: 'pending', pollAfterMs: tiktokPolling.pollIntervalMs };

function videoOf(input: Input): { readonly caption: string; readonly video: MediaRef } {
  const { spec, item } = planOf(tiktokManifest, input);
  const [video, ...rest] = item.media;
  if (video === undefined || rest.length > 0 || spec.media.video === undefined)
    throw permanent('video_required');
  checkVideoFile(spec.media.video, video);
  return { caption: item.text, video };
}

export async function publishVideo(ctx: PublishContext, input: Input): Promise<PublishOutcome> {
  const consent = consentOf(input.consent);
  const { caption, video } = videoOf(input);
  const token = input.credentials.accessToken;
  const creator = await readCreator(ctx, token);
  const info = postInfo({ consent, creator, settings: input.settings, caption, video });
  const bytes = await ctx.media.read(video.id);
  const plan = planChunks(bytes.byteLength);
  const opened = await initUpload(ctx, token, info, plan);
  await ctx.checkpoint({ publishId: opened.publishId });
  await beginPublicSend(ctx, 'upload', { publishId: opened.publishId });
  await sendChunks({ ctx, mime: video.mime, bytes, plan }, opened.uploadUrl);
  return pending;
}

function publishIdOf(input: Input): string | undefined {
  return tiktokState.safeParse(input.state).data?.publishId;
}

function published(status: PublishStatus & { kind: 'complete' }, id: string) {
  return { remoteId: status.postId ?? id };
}

export async function pollVideo(ctx: PublishContext, input: Input): Promise<PublishOutcome> {
  const id = publishIdOf(input);
  if (id === undefined) throw permanent('state_invalid');
  const status = await fetchStatus(ctx, input.credentials.accessToken, id);
  if (status.kind === 'complete') return { kind: 'published', ...published(status, id) };
  if (status.kind === 'failed') throw new ProviderFailure(failedPublish(status.reason, ctx.now()));
  return pending;
}

function settled(status: PublishStatus, id: string, size: number | undefined): VerifyOutcome {
  switch (status.kind) {
    case 'complete':
      return { kind: 'found', ...published(status, id) };
    case 'failed':
      return { kind: status.reason === RETRYABLE_REASON ? 'absent' : 'inconclusive' };
    case 'uploading': {
      const sent = status.uploadedBytes;
      const short = sent !== undefined && size !== undefined && sent < size;
      return { kind: short ? 'absent' : 'inconclusive' };
    }
    case 'processing':
      return { kind: 'inconclusive' };
  }
}

export async function verifyVideo(ctx: PublishContext, input: Input): Promise<VerifyOutcome> {
  const id = publishIdOf(input);
  if (id === undefined) return { kind: 'inconclusive' };
  try {
    const status = await fetchStatus(ctx, input.credentials.accessToken, id);
    return settled(status, id, input.items[0]?.media[0]?.bytes);
  } catch (error) {
    if (isProviderFailure(error)) return { kind: 'inconclusive' };
    throw error;
  }
}
