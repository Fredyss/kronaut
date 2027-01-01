import type { Database, TenantDb } from '@kronaut/db';
import {
  extractStill,
  type MediaStore,
  SealedFileError,
  storageKey,
  VideoToolError,
  type VideoToolOptions,
} from '@kronaut/media';
import { unprocessable } from '../../../base/http/issues.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { createTurns } from '../../../base/http/turns.ts';
import type { Moment, SavedStill, StillProblem, Stills } from '../../../flow/posts/deps.ts';
import {
  lockStorageKeys,
  removeIfUnreferenced,
} from '../../../records/original-availability/key-lock.ts';
import { ORIGINAL_COLUMNS, originalOf } from '../../../records/original-availability/original.ts';
import { checkOriginals, MARKED } from '../../../records/original-availability/stored-files.ts';
import { drawnImage, ingestImage, type PreparedImage } from '../ingest.ts';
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
  readonly marked: boolean;
}

async function readyVideos(
  trx: TenantDb,
  workspaceId: string,
  moments: readonly Moment[],
): Promise<Map<string, Video>> {
  const rows = await trx
    .selectFrom('media_assets')
    .select(['id', 'storage_key', 'original_name', 'duration_ms', ...ORIGINAL_COLUMNS, MARKED])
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

type Taken = PreparedImage | StillProblem;

// A refusal the draft can name, not a 5xx: the web app takes that for a draft that may be saved, and sends it again.
function problemOf(err: VideoToolError): StillProblem {
  return err.kind === 'timeout' || err.kind === 'killed' ? 'moment_too_slow' : 'moment_unreadable';
}

async function pictureOf(
  { store, tools }: StillsDeps,
  { logger }: RequestContext,
  { video, atMs, deadline }: { video: Video; atMs: number; deadline: number },
): Promise<Taken> {
  try {
    const bytes = await store.withFile(video.storage_key, (path) => {
      const left = Math.max(1, deadline - performance.now());
      const timeoutMs = Math.min(left, tools?.timeoutMs ?? ONE_PICTURE_MS);
      return extractStill(path, atMs, { ...tools, timeoutMs });
    });
    return bytes === null ? 'moment_unreadable' : drawnImage(bytes, nameOf(video, atMs));
  } catch (err) {
    if (err instanceof SealedFileError) return 'moment_unreadable';
    if (!(err instanceof VideoToolError)) throw err;
    logger.error({ err }, 'a cover could not be taken out of a video');
    return problemOf(err);
  }
}

export interface StillsDeps {
  readonly db: Database;
  readonly store: MediaStore;
  readonly tools?: VideoToolOptions;
  readonly allMs?: number;
}

// Reads a video once, however many moments of it are asked for.
function damagedVideos({ db, store }: StillsDeps, { logger }: RequestContext, workspaceId: string) {
  const states = new Map<string, Promise<boolean>>();
  return ({ id }: Video): Promise<boolean> => {
    const media = { workspaceId, mediaIds: [id] };
    const state =
      states.get(id) ??
      checkOriginals({ db, store, logger }, media).then((found) => found !== 'good');
    states.set(id, state);
    return state;
  };
}

interface Taking {
  readonly asked: ReadonlyMap<string, Moment>;
  readonly videos: ReadonlyMap<string, Video>;
  readonly deadline: number;
  readonly pictures: Map<string, Taken>;
  readonly isDamaged: (video: Video) => Promise<boolean>;
}

async function takeAll(
  deps: StillsDeps,
  ctx: RequestContext,
  { asked, videos, deadline, pictures, isDamaged }: Taking,
) {
  for (const [key, { videoId, atMs }] of asked) {
    const video = videos.get(videoId);
    // The draft's own checks name what is wrong with the video or the time.
    if (video?.duration_ms == null || atMs > video.duration_ms) continue;
    const taken =
      video.marked && (await isDamaged(video))
        ? 'media_damaged'
        : await pictureOf(deps, ctx, { video, atMs, deadline });
    const damaged = taken === 'moment_unreadable' && (await isDamaged(video));
    pictures.set(key, damaged ? 'media_damaged' : taken);
  }
}

interface Saving {
  readonly ctx: RequestContext;
  readonly deps: StillsDeps;
  readonly workspaceId: string;
}

interface Label {
  readonly id: string;
  readonly ai_generated: boolean;
  readonly ai_locked: boolean;
}

function storedPictures(trx: TenantDb, workspaceId: string, keys: readonly string[]) {
  return trx
    .selectFrom('media_assets')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('storage_key', 'in', keys);
}

// All at once and in order, or two drafts with the same moments could wait for each other. The videos are locked too,
// so an AI label set on one meanwhile waits and then reaches its picture. A label on another video with the same
// pictures locks those by id as well.
async function lockAll(
  trx: TenantDb,
  workspaceId: string,
  keys: readonly string[],
  moments: readonly Moment[],
): Promise<ReadonlyMap<string, Label>> {
  const videos = await trx
    .selectFrom('media_assets')
    .select(['id', 'ai_generated', 'ai_locked'])
    .where('workspace_id', '=', workspaceId)
    .where(
      'id',
      'in',
      moments.map(({ videoId }) => videoId),
    )
    .orderBy('id')
    .forShare()
    .execute();
  await storedPictures(trx, workspaceId, keys).orderBy('id').forNoKeyUpdate().execute();
  return new Map(videos.map((video) => [video.id, video]));
}

async function saveStill(
  trx: TenantDb,
  { ctx, deps: { db, store }, workspaceId }: Saving,
  { video, atMs }: { readonly video: Label; readonly atMs: number },
  picture: PreparedImage,
): Promise<SavedStill> {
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
    .values({ workspace_id: workspaceId, image_id: imageId, video_id: video.id, at_ms: atMs })
    // Two moments can look the same; the picture keeps the first.
    .onConflict((oc) => oc.doNothing())
    .execute();
  return { id: imageId };
}

export function createStills(deps: StillsDeps): Stills {
  return {
    async take(ctx, workspaceId, moments) {
      const asked = new Map(moments.map((moment) => [keyOf(moment), moment]));
      const pictures = new Map<string, Taken>();
      if (asked.size > 0) {
        ctx.authorize('media:write', { workspaceId });
        if (asked.size > MOMENTS_AT_ONCE) {
          throw unprocessable([{ path: 'body', code: 'too_many_moments', limit: MOMENTS_AT_ONCE }]);
        }
        await taking(workspaceId, async () => {
          const deadline = performance.now() + (deps.allMs ?? ALL_PICTURES_MS);
          const videos = await ctx.tenant((trx) => readyVideos(trx, workspaceId, moments), 'read');
          const isDamaged = damagedVideos(deps, ctx, workspaceId);
          await takeAll(deps, ctx, { asked, videos, deadline, pictures, isDamaged });
        });
      }
      const keys = [...pictures.values()].flatMap((picture) =>
        typeof picture === 'string' ? [] : [storageKey(workspaceId, picture.sha256)],
      );
      const videoIds = [...new Set(moments.map(({ videoId }) => videoId))];
      return {
        async hold(trx) {
          await lockStorageKeys(trx, keys);
          const stored =
            keys.length === 0 ? [] : await storedPictures(trx, workspaceId, keys).execute();
          let labels: ReadonlyMap<string, Label> | null = null;
          return {
            pictures: stored.map(({ id }) => id),
            videos: videoIds,
            async save(moment) {
              const picture = pictures.get(keyOf(moment));
              if (picture === undefined) return { code: 'moment_unreadable' };
              if (typeof picture === 'string') return { code: picture };
              // The right can end while the picture is taken.
              ctx.authorize('media:write', { workspaceId });
              labels ??= await lockAll(trx, workspaceId, keys, moments);
              const video = labels.get(moment.videoId);
              if (video === undefined) return { code: 'moment_unreadable' };
              const { atMs } = moment;
              return await saveStill(trx, { ctx, deps, workspaceId }, { video, atMs }, picture);
            },
          };
        },
      };
    },
  };
}
