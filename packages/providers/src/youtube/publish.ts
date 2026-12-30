import {
  isProviderFailure,
  type MediaRef,
  ProviderFailure,
  type PublishContext,
  type PublishInput,
  type PublishItem,
  type PublishOutcome,
  type VerifyOutcome,
} from '@kronaut/core';
import * as z from 'zod';
import { permanent } from '../_kit/failure.ts';
import { checkVideoFile, planOf } from '../_kit/meta-input.ts';
import { beginPublicSend } from '../_kit/public-send.ts';
import { type YoutubeSettings, youtubeManifest } from './manifest.ts';
import type { YoutubeCredentials } from './oauth.ts';
import {
  initiate,
  queryStatus,
  type Session,
  sendChunks,
  sessionTarget,
  type Upload,
  videoId,
} from './upload.ts';

type Input = PublishInput<YoutubeCredentials, YoutubeSettings>;

const UPLOAD_STEP = 'upload_video';
const WATCH_URL = 'https://www.youtube.com/watch?v=';

const youtubeState = z.object({
  sessionUri: z.string().optional(),
  sentAt: z.iso.datetime().optional(),
  videoId: videoId.optional(),
});
type State = z.infer<typeof youtubeState>;

interface Opened {
  readonly session: Session;
  readonly offset: number;
  readonly state: State;
}

interface Video {
  readonly item: PublishItem;
  readonly ref: MediaRef;
}

function stateOf(value: unknown): State {
  const { success, data } = youtubeState.safeParse(value);
  if (success) return data;
  throw permanent('state_invalid');
}

function videoOf(input: Input): Video {
  const { spec, item } = planOf(youtubeManifest, input);
  const [ref, ...rest] = item.media;
  if (ref === undefined || rest.length > 0 || spec.media.video === undefined)
    throw permanent('video_required');
  checkVideoFile(spec.media.video, ref);
  return { item, ref };
}

function metadataOf(settings: YoutubeSettings, { item, ref }: Video): unknown {
  const { title, privacy, madeForKids } = settings;
  if (title === undefined || title.trim() === '') throw permanent('title_missing');
  return {
    snippet: { title, description: item.text },
    status: {
      privacyStatus: privacy,
      containsSyntheticMedia: ref.aiGenerated,
      ...(madeForKids === undefined ? {} : { selfDeclaredMadeForKids: madeForKids }),
    },
  };
}

function watch(id: string): { readonly remoteId: string; readonly url: string } {
  return { remoteId: id, url: `${WATCH_URL}${id}` };
}

async function completed(ctx: PublishContext, state: State, id: string): Promise<PublishOutcome> {
  await ctx.checkpoint({
    ...(state.sentAt === undefined ? {} : { sentAt: state.sentAt }),
    videoId: id,
  });
  return { kind: 'published', ...watch(id) };
}

async function start(upload: Upload, metadata: unknown): Promise<Opened> {
  const uri = await initiate(upload, metadata);
  const opened = { sessionUri: uri.href };
  await upload.ctx.checkpoint(opened);
  return { session: { ...upload, uri }, offset: 0, state: opened };
}

// Sends no byte of the video, so it may still end the run as not sent.
async function open(upload: Upload, state: State, metadata: unknown): Promise<Opened | string> {
  if (state.sessionUri === undefined) return start(upload, metadata);
  const session = { ...upload, uri: sessionTarget(state.sessionUri) };
  const progress = await queryStatus(session, 'private');
  if (progress.kind === 'done') return progress.videoId;
  if (progress.kind === 'incomplete') return { session, offset: progress.offset, state };
  if (state.sentAt === undefined) return start(upload, metadata);
  await upload.ctx.step(UPLOAD_STEP);
  throw new ProviderFailure({ kind: 'ambiguous', detail: 'upload_session_expired' });
}

async function beginUpload(ctx: PublishContext, state: State): Promise<State> {
  if (state.sentAt === undefined) return beginPublicSend(ctx, UPLOAD_STEP, state);
  await ctx.step(UPLOAD_STEP);
  return state;
}

export async function publishVideo(ctx: PublishContext, input: Input): Promise<PublishOutcome> {
  const video = videoOf(input);
  const initial = stateOf(input.state);
  if (initial.videoId !== undefined) return { kind: 'published', ...watch(initial.videoId) };
  const metadata = metadataOf(input.settings, video);
  const upload: Upload = { ctx, token: input.credentials.accessToken, total: video.ref.bytes };
  const opened = await open(upload, initial, metadata);
  if (typeof opened === 'string') return completed(ctx, initial, opened);
  const bytes = await ctx.media.read(video.ref.id);
  const state = await beginUpload(ctx, opened.state);
  return completed(ctx, state, await sendChunks(opened.session, bytes, opened.offset));
}

export async function verifyUpload(ctx: PublishContext, input: Input): Promise<VerifyOutcome> {
  const state = youtubeState.safeParse(input.state).data;
  if (state?.videoId !== undefined) return { kind: 'found', ...watch(state.videoId) };
  const ref = input.items[0]?.media[0];
  if (state?.sessionUri === undefined || ref === undefined) return { kind: 'inconclusive' };
  try {
    const uri = sessionTarget(state.sessionUri);
    const session = { ctx, token: input.credentials.accessToken, total: ref.bytes, uri };
    const progress = await queryStatus(session, 'none');
    if (progress.kind === 'done') return { kind: 'found', ...watch(progress.videoId) };
    return { kind: progress.kind === 'incomplete' ? 'absent' : 'inconclusive' };
  } catch (error) {
    if (isProviderFailure(error)) return { kind: 'inconclusive' };
    throw error;
  }
}
