import type { Database, TenantDb } from '@kronaut/db';
import {
  extractStill,
  type MediaStore,
  storageKey,
  VideoToolError,
  type VideoToolOptions,
} from '@kronaut/media';
import { HttpError } from '../../../base/http/errors.ts';
import { unprocessable } from '../../../base/http/issues.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { createTurns } from '../../../base/http/turns.ts';
import type { Moment, Stills } from '../../../flow/posts/deps.ts';
import { ORIGINAL_COLUMNS, originalOf } from '../../../records/original-availability/original.ts';
import { drawnImage, ingestImage, type PreparedImage } from '../ingest.ts';
import { removeIfUnreferenced } from '../key-lock.ts';
import { recorderOf } from '../media-audit.ts';
import { internalId } from '../routes.ts';

const MOMENTS_AT_ONCE = 10;
const NAME_MAX = 200;
const ONE_PICTURE_MS = 20_000;
const ALL_PICTURES_MS = 30_000;

const taking = createTurns({ total: 2, perWorkspace: 1 });

const keyOf = ({ videoId, atMs }: Moment) => `${videoId}:${atMs}`;

interface Video {
  readonly id: string;
  readonly storage_key: string;
  readonly original_name: string | null;
  readonly duration_ms: number | null;
}

async function readyVideos(
  trx: TenantDb,
  workspaceId: string,
  moments: readonly Moment[],
): Promise<Map<string, Video>> {
  const rows = await trx
    .selectFrom('media_assets')
    .select(['id', 'storage_key', 'original_name', 'duration_ms', ...ORIGINAL_COLUMNS])
    .where('workspace_id', '=', workspaceId)
    .where(
      'id',
      'in',
      moments.map((moment) => moment.videoId),
    )
    .where('kind', '=', 'video')
    .where('deleted_at', 'is', null)
    .execute();
  return new Map(rows.filter((row) => originalOf(row) === 'stored').map((row) => [row.id, row]));
}

function nameOf({ original_name }: Video, atMs: number): string {
  const plain = (original_name ?? 'video').replace(/\.[^.]*$/u, '');
  return `${[...plain].slice(0, NAME_MAX).join('')} ${(atMs / 1000).toFixed(1)}s.jpg`;
}

async function pictureOf(
  { store, tools }: StillsDeps,
  video: Video,
  atMs: number,
  deadline: number,
): Promise<PreparedImage | null> {
  const left = Math.max(1, deadline - performance.now());
  const timeoutMs = Math.min(left, tools?.timeoutMs ?? ONE_PICTURE_MS);
  try {
    const bytes = await store.withFile(video.storage_key, (path) =>
      extractStill(path, atMs, { ...tools, timeoutMs }),
    );
    return bytes === null ? null : drawnImage(bytes, nameOf(video, atMs));
  } catch (err) {
    if (!(err instanceof VideoToolError)) throw err;
    if (err.kind === 'failed') return null;
    if (err.kind === 'missing') throw err;
    throw new HttpError('unavailable', 'Taking the picture out of the video took too long.', {
      details: [{ path: 'body', code: 'took_too_long' }],
    });
  }
}

export interface StillsDeps {
  readonly db: Database;
  readonly store: MediaStore;
  readonly tools?: VideoToolOptions;
  readonly allMs?: number;
}

interface Taking {
  readonly asked: ReadonlyMap<string, Moment>;
  readonly videos: ReadonlyMap<string, Video>;
  readonly deadline: number;
  readonly pictures: Map<string, PreparedImage>;
}

async function takeAll(deps: StillsDeps, { asked, videos, deadline, pictures }: Taking) {
  for (const [key, { videoId, atMs }] of asked) {
    const video = videos.get(videoId);
    // The draft's own checks name what is wrong with the video or the time.
    if (video?.duration_ms == null || atMs > video.duration_ms) continue;
    const picture = await pictureOf(deps, video, atMs, deadline);
    if (picture !== null) pictures.set(key, picture);
  }
}

interface Saving {
  readonly ctx: RequestContext;
  readonly deps: StillsDeps;
  readonly workspaceId: string;
}

async function saveStill(
  trx: TenantDb,
  { ctx, deps: { db, store }, workspaceId }: Saving,
  { videoId, atMs }: Moment,
  picture: PreparedImage,
): Promise<string | null> {
  // The right can end while the picture is taken.
  ctx.authorize('media:write', { workspaceId });
  // Locked, so an AI label set on the video meanwhile waits and then reaches the picture too.
  const video = await trx
    .selectFrom('media_assets')
    .select(['ai_generated', 'ai_locked'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', videoId)
    .forShare()
    .executeTakeFirst();
  if (video === undefined) return null;
  const target = {
    workspaceId,
    aiGenerated: video.ai_generated,
    aiLocked: video.ai_locked,
    recorder: await recorderOf(trx, workspaceId, ctx),
  };
  // A draft that is refused after this takes its rows back, and nothing else would find the file.
  const key = storageKey(workspaceId, picture.sha256);
  ctx.onRollback(() => removeIfUnreferenced(db, store, workspaceId, key));
  const imageId = internalId('media', (await ingestImage(trx, store, target, picture)).id);
  await trx
    .insertInto('media_stills')
    .values({ workspace_id: workspaceId, image_id: imageId, video_id: videoId, at_ms: atMs })
    // Two moments can look the same; the picture keeps the first.
    .onConflict((oc) => oc.doNothing())
    .execute();
  return imageId;
}

export function createStills(deps: StillsDeps): Stills {
  return {
    async take(ctx, workspaceId, moments) {
      const asked = new Map(moments.map((moment) => [keyOf(moment), moment]));
      const pictures = new Map<string, PreparedImage>();
      if (asked.size > 0) {
        ctx.authorize('media:write', { workspaceId });
        if (asked.size > MOMENTS_AT_ONCE) {
          throw unprocessable([{ path: 'body', code: 'too_many_moments', limit: MOMENTS_AT_ONCE }]);
        }
        await taking(workspaceId, async () => {
          const deadline = performance.now() + (deps.allMs ?? ALL_PICTURES_MS);
          const videos = await ctx.tenant((trx) => readyVideos(trx, workspaceId, moments), 'read');
          await takeAll(deps, { asked, videos, deadline, pictures });
        });
      }
      return {
        async save(trx, moment) {
          const picture = pictures.get(keyOf(moment));
          if (picture === undefined) return null;
          return await saveStill(trx, { ctx, deps, workspaceId }, moment, picture);
        },
      };
    },
  };
}
