import { createHash } from 'node:crypto';
import { extractPoster, storageKey, type VideoToolOptions } from '@kronaut/media';
import type { MediaJob } from '../../../infrastructure/jobs/media-jobs.ts';

export interface Poster {
  readonly key: string;
  readonly sha256: Buffer;
  readonly picture: Uint8Array;
}

export const POSTER_TRANSFORM = createHash('sha256').update('poster:thumb_768:v1').digest();

// Two videos can open on the same picture, and a rendition's storage key is unique.
function ownKey({ workspaceId, id }: MediaJob, sha256: Buffer): string {
  return storageKey(workspaceId, createHash('sha256').update(id).update(sha256).digest());
}

export async function posterOf(
  job: MediaJob,
  master: { readonly path: string; readonly durationMs: number },
  tools?: VideoToolOptions,
): Promise<Poster> {
  const picture = await extractPoster(master.path, master.durationMs, tools);
  const sha256 = createHash('sha256').update(picture).digest();
  return { key: ownKey(job, sha256), sha256, picture };
}
