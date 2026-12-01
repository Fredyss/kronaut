const BASE_MS = 30_000;
const UPLOAD_BYTES_PER_SECOND = 125_000;
const PROCESSING_HEADROOM_MS = 30_000;

export function uploadTimeoutMs(bytes: number): number {
  return BASE_MS + Math.ceil((bytes * 1000) / UPLOAD_BYTES_PER_SECOND) + PROCESSING_HEADROOM_MS;
}
