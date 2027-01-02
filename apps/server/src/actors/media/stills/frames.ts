import type { Database, TenantDb } from '@kronaut/db';
import {
  extractStill,
  isDiskFull,
  type MediaStore,
  SealedFileError,
  VideoToolError,
  type VideoToolOptions,
} from '@kronaut/media';
import type { RequestContext } from '../../../base/http/request.ts';
import type { Moment, StillProblem } from '../../../flow/posts/deps.ts';
import { ORIGINAL_COLUMNS, originalOf } from '../../../records/original-availability/original.ts';
import { checkOriginals, MARKED } from '../../../records/original-availability/stored-files.ts';
import { drawnImage, type PreparedImage } from '../ingest.ts';

const NAME_MAX = 200;
const ONE_PICTURE_MS = 20_000;
const ALL_PICTURES_MS = 30_000;
const NO_COVER = 'a cover could not be taken out of a video';

export const keyOf = ({ videoId, atMs }: Moment) => `${videoId}:${atMs}`;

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

export type Taken = PreparedImage | StillProblem;

export interface StillsDeps {
  readonly db: Database;
  readonly store: MediaStore;
  readonly tools?: VideoToolOptions;
  readonly allMs?: number;
}

interface Asked {
  readonly video: Video;
  readonly moments: readonly number[];
  readonly deadline: number;
  // The same moment, for the work on the whole file.
  readonly late: AbortSignal;
}

async function pictureOf(
  { tools }: StillsDeps,
  { logger }: RequestContext,
  path: string,
  { video, atMs, deadline }: { video: Video; atMs: number; deadline: number },
): Promise<Taken> {
  const left = deadline - performance.now();
  if (left <= 0) return 'moment_too_slow';
  try {
    const timeoutMs = Math.min(left, tools?.timeoutMs ?? ONE_PICTURE_MS);
    return drawnImage(await extractStill(path, atMs, { ...tools, timeoutMs }), nameOf(video, atMs));
  } catch (err) {
    if (!(err instanceof VideoToolError)) throw err;
    logger.error({ err }, NO_COVER);
    return err.kind === 'timeout' || err.kind === 'killed'
      ? 'moment_too_slow'
      : 'moment_unreadable';
  }
}

// All from one copy of the video, because making it can take longer than the pictures. Null when the store gives no file.
async function picturesOf(
  deps: StillsDeps,
  ctx: RequestContext,
  { video, moments, deadline, late }: Asked,
): Promise<ReadonlyMap<number, Taken> | null> {
  const takeAll = async (path: string) => {
    const pictures = new Map<number, Taken>();
    for (const atMs of moments) {
      pictures.set(atMs, await pictureOf(deps, ctx, path, { video, atMs, deadline }));
    }
    return pictures;
  };
  try {
    return await deps.store.withFile(video.storage_key, takeAll, late);
  } catch (err) {
    if (err instanceof SealedFileError) return null;
    throw err;
  }
}

// A refusal the draft can name, not a 5xx: the web app takes that for a draft that may be saved, and sends it again.
function problemOf(err: unknown, late: AbortSignal): StillProblem | null {
  if (late.aborted && err === late.reason) return 'moment_too_slow';
  return isDiskFull(err) ? 'moment_no_room' : null;
}

const allRead = (pictures: ReadonlyMap<number, Taken>) =>
  ![...pictures.values()].includes('moment_unreadable');

// Reads the whole file when the video is marked, before anything is taken out of it, and otherwise when a moment of it
// or the file itself can't be read. That look encrypts a good file that was put back plain, so then the store gives it.
async function takenFrom(
  deps: StillsDeps,
  ctx: RequestContext,
  { workspaceId, ...asked }: Asked & { readonly workspaceId: string },
): Promise<ReadonlyMap<number, Taken>> {
  const { video, moments, late } = asked;
  const all = (problem: StillProblem) => new Map(moments.map((atMs) => [atMs, problem]));
  const isDamaged = async () => {
    const media = { workspaceId, mediaIds: [video.id] };
    return (await checkOriginals({ ...deps, logger: ctx.logger }, media, late)) !== 'good';
  };
  let pictures: ReadonlyMap<number, Taken> | null = null;
  try {
    if (video.marked && (await isDamaged())) return all('media_damaged');
    pictures = await picturesOf(deps, ctx, asked).catch((err: unknown) => {
      if (problemOf(err, late) !== null) throw err;
      ctx.logger.error({ err }, NO_COVER);
      return null;
    });
    if (pictures !== null && (video.marked || allRead(pictures))) return pictures;
    if (await isDamaged()) return all('media_damaged');
    return pictures ?? (await picturesOf(deps, ctx, asked)) ?? all('moment_unreadable');
  } catch (err) {
    const problem = problemOf(err, late);
    if (problem === null) throw err;
    ctx.logger.error({ err }, NO_COVER);
    return pictures ?? all(problem);
  }
}

// By `keyOf` of the moment. The draft's own checks name what is wrong with a video or a time that is left out here.
export async function takePictures(
  deps: StillsDeps,
  ctx: RequestContext,
  { workspaceId, moments }: { readonly workspaceId: string; readonly moments: readonly Moment[] },
): Promise<ReadonlyMap<string, Taken>> {
  const allMs = deps.allMs ?? ALL_PICTURES_MS;
  const limit = { deadline: performance.now() + allMs, late: AbortSignal.timeout(allMs) };
  const videos = await ctx.tenant((trx) => readyVideos(trx, workspaceId, moments), 'read');
  const pictures = new Map<string, Taken>();
  for (const video of videos.values()) {
    const { id: videoId, duration_ms: end } = video;
    const inside = moments.filter((one) => one.videoId === videoId && one.atMs <= (end ?? -1));
    const times = [...new Set(inside.map(({ atMs }) => atMs))];
    if (times.length === 0) continue;
    const taken = await takenFrom(deps, ctx, { workspaceId, video, moments: times, ...limit });
    for (const [atMs, picture] of taken) pictures.set(keyOf({ videoId, atMs }), picture);
  }
  return pictures;
}
