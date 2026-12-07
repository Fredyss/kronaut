import { permanent } from '../_kit/meta-graph.ts';

export const CHUNK_BYTES = 10_000_000;
const MAX_CHUNKS = 1_000;

export interface ByteRange {
  readonly start: number;
  readonly end: number;
}

export interface ChunkPlan {
  readonly videoSize: number;
  readonly chunkSize: number;
  readonly ranges: readonly ByteRange[];
}

export function planChunks(videoSize: number): ChunkPlan {
  if (!Number.isSafeInteger(videoSize) || videoSize < 1) throw permanent('video_required');
  if (videoSize <= CHUNK_BYTES)
    return { videoSize, chunkSize: videoSize, ranges: [{ start: 0, end: videoSize }] };
  const count = Math.floor(videoSize / CHUNK_BYTES);
  if (count > MAX_CHUNKS) throw permanent('video_too_large');
  const ranges = Array.from({ length: count }, (_, index) => ({
    start: index * CHUNK_BYTES,
    end: index === count - 1 ? videoSize : (index + 1) * CHUNK_BYTES,
  }));
  return { videoSize, chunkSize: CHUNK_BYTES, ranges };
}
