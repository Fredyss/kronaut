import {
  type MediaGetResponse,
  type MediaImportCreateResponse,
  mediaGet,
  mediaImportCreate,
  mediaImportGet,
} from '@kronaut/sdk';
import { errorStatus, isAmbiguous } from '../../base/api/errors.ts';
import { withRetry } from '../../base/api/retry.ts';
import { type KeyHeaders, type WriteKey, writeKey } from '../../base/api/write-key.ts';
import type { VideoApi } from '../../composer/compose/media/video-upload.ts';

const POLL_MS = 2000;
const TOO_MANY_REQUESTS = 429;

type Asset = Pick<
  MediaGetResponse,
  'id' | 'kind' | 'mime' | 'bytes' | 'state' | 'rejectedReason' | 'duplicateOf'
>;

export type FetchedAsset = Pick<Asset, 'id' | 'kind' | 'mime' | 'bytes'>;

export type MediaResult =
  | { readonly kind: 'ready'; readonly asset: FetchedAsset }
  | { readonly kind: 'failed' }
  | { readonly kind: 'rejected' };

export interface RateLimited {
  readonly kind: 'media_rate_limited';
}

export const RATE_LIMITED: RateLimited = { kind: 'media_rate_limited' };

export type LinkOutcome = MediaResult | RateLimited;

const FAILED: MediaResult = { kind: 'failed' };
const REJECTED: MediaResult = { kind: 'rejected' };

async function startImport(api: VideoApi, url: string, key: WriteKey, signal: AbortSignal) {
  const request = { path: { workspaceId: api.workspaceId }, body: { url } };
  const create = (keyed: typeof request & { headers: KeyHeaders }) =>
    withRetry(api, signal, () => mediaImportCreate({ client: api.client, ...keyed, signal }));
  try {
    return (await key.send(request, create)).data;
  } catch (error) {
    key.failed(error);
    if (errorStatus(error) === TOO_MANY_REQUESTS) return null;
    throw error;
  }
}

async function getImport(api: VideoApi, importId: string, signal: AbortSignal) {
  const path = { workspaceId: api.workspaceId, importId };
  return (await mediaImportGet({ client: api.client, path, signal })).data;
}

async function getAsset(api: VideoApi, mediaId: string, signal: AbortSignal): Promise<Asset> {
  const path = { workspaceId: api.workspaceId, mediaId };
  return (await mediaGet({ client: api.client, path, signal })).data;
}

async function settled(api: VideoApi, first: Asset, signal: AbortSignal): Promise<Asset> {
  let asset = first;
  while (asset.state !== 'ready' && asset.state !== 'rejected') {
    await api.wait(POLL_MS, signal);
    asset = await withRetry(api, signal, () => getAsset(api, first.id, signal));
  }
  return asset;
}

async function importedAsset(api: VideoApi, first: MediaImportCreateResponse, signal: AbortSignal) {
  let job = first;
  while (job.state === 'pending' || job.state === 'fetching') {
    await api.wait(POLL_MS, signal);
    const { id } = job;
    job = await withRetry(api, signal, () => getImport(api, id, signal));
  }
  return job.state === 'done' ? job.media : null;
}

function ready({ id, kind, mime, bytes }: Asset): MediaResult {
  return { kind: 'ready', asset: { id, kind, mime, bytes } };
}

async function usable(api: VideoApi, imported: Asset, signal: AbortSignal): Promise<MediaResult> {
  const asset = await settled(api, imported, signal);
  if (asset.state === 'ready') return ready(asset);
  if (asset.rejectedReason !== 'video_duplicate' || asset.duplicateOf === null) return REJECTED;
  const keptId = asset.duplicateOf;
  const first = await withRetry(api, signal, () => getAsset(api, keptId, signal));
  const kept = await settled(api, first, signal);
  return kept.state === 'ready' ? ready(kept) : REJECTED;
}

const KEEPS_KEY: ReadonlySet<number> = new Set([401, TOO_MANY_REQUESTS]);

// A poll refused for good (a 404 on a deleted asset) means the import can't finish, so a retry
// must start a new one; a lost poll, a sign-in or a backoff keeps the key to replay the create.
function isFinal(error: unknown): boolean {
  const status = errorStatus(error);
  return !isAmbiguous(error) && status !== null && !KEEPS_KEY.has(status);
}

async function finishImport(
  api: VideoApi,
  started: MediaImportCreateResponse,
  key: WriteKey,
  signal: AbortSignal,
): Promise<MediaResult> {
  try {
    const imported = await importedAsset(api, started, signal);
    const result = imported === null ? FAILED : await usable(api, imported, signal);
    key.done();
    return result;
  } catch (error) {
    signal.throwIfAborted();
    if (isFinal(error)) key.done();
    return FAILED;
  }
}

export async function fetchLink(
  api: VideoApi,
  url: string,
  key: WriteKey,
  signal: AbortSignal,
): Promise<LinkOutcome> {
  let started: MediaImportCreateResponse | null;
  try {
    started = await startImport(api, url, key, signal);
  } catch {
    signal.throwIfAborted();
    return FAILED;
  }
  return started === null ? RATE_LIMITED : finishImport(api, started, key, signal);
}

export interface FetchProgress {
  readonly current: number;
  readonly total: number;
}

export interface FetchRun {
  readonly api: VideoApi;
  readonly urls: readonly string[];
  readonly keys: Map<string, WriteKey>;
  readonly store: Map<string, MediaResult>;
  readonly signal: AbortSignal;
}

export async function fetchAll(
  run: FetchRun,
  onStep: (progress: FetchProgress | null) => void,
): Promise<boolean> {
  const total = run.urls.length;
  onStep({ current: 1, total });
  for (const [index, url] of run.urls.entries()) {
    const key = run.keys.get(url) ?? writeKey('create');
    run.keys.set(url, key);
    let outcome: LinkOutcome;
    try {
      outcome = await fetchLink(run.api, url, key, run.signal);
    } catch {
      return false;
    }
    if (outcome.kind === 'media_rate_limited') return true;
    run.store.set(url, outcome);
    onStep(index + 1 === total ? null : { current: index + 2, total });
  }
  return false;
}
