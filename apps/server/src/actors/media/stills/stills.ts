import type { TenantDb } from '@kronaut/db';
import { storageKey } from '@kronaut/media';
import { unprocessable } from '../../../base/http/issues.ts';
import type { RequestContext } from '../../../base/http/request.ts';
import { createTurns } from '../../../base/http/turns.ts';
import type { Moment, SavedStill, Stills } from '../../../flow/posts/deps.ts';
import {
  lockStorageKeys,
  removeIfUnreferenced,
} from '../../../records/original-availability/key-lock.ts';
import { ingestImage, type PreparedImage } from '../ingest.ts';
import { recorderOf } from '../media-audit.ts';
import { internalId } from '../routes.ts';
import { keyOf, type StillsDeps, type Taken, takePictures } from './frames.ts';

const MOMENTS_AT_ONCE = 10;
const taking = createTurns({ total: 2, perWorkspace: 1 });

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
      const asked = new Set(moments.map(keyOf));
      let pictures: ReadonlyMap<string, Taken> = new Map();
      if (asked.size > 0) {
        ctx.authorize('media:write', { workspaceId });
        if (asked.size > MOMENTS_AT_ONCE) {
          throw unprocessable([{ path: 'body', code: 'too_many_moments', limit: MOMENTS_AT_ONCE }]);
        }
        pictures = await taking(workspaceId, () =>
          takePictures(deps, ctx, { workspaceId, moments }),
        );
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
