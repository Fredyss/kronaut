import { type Client, mediaUpload } from '@kronaut/sdk';
import { errorCode, errorStatus, retryAfterSeconds } from '../../../base/api/errors.ts';
import { toBase64 } from '../../../base/api/file-bytes.ts';
import { sleep } from '../../../base/api/retry.ts';
import { distinctImages } from '../content/contents.ts';
import type { ComposeImage, ComposeInput } from './compose-input.ts';
import {
  type FailedImage,
  MarkedImageError,
  SubmitError,
  type SubmitTarget,
} from './submit-error.ts';

const WAIT_PER_SAVE_MS = 20_000;
const DEFAULT_WAIT_MS = 5000;
const SHORTEST_WAIT_MS = 1000;

interface UploadEntry {
  readonly key: string;
  uploaded: { readonly id: string; readonly marked: boolean } | null;
}

export type UploadCache = Map<string, UploadEntry>;

interface MediaTarget {
  readonly client: Client;
  readonly workspaceId: string;
  readonly uploads: UploadCache;
}

interface UploadRun extends MediaTarget {
  readonly patience: { leftMs: number };
}

type NewImage = ComposeImage & { readonly file: File };

async function send(s: MediaTarget, image: NewImage, key: string) {
  const filename = image.file.name === '' ? {} : { filename: image.file.name.slice(0, 255) };
  const { data } = await mediaUpload({
    client: s.client,
    path: { workspaceId: s.workspaceId },
    body: {
      ...filename,
      dataBase64: await toBase64(image.file),
      ...(image.aiGenerated ? { aiGenerated: true } : {}),
    },
    headers: { 'Idempotency-Key': key },
  });
  return { id: data.id, marked: data.aiGenerated };
}

function isBusy(error: unknown): boolean {
  return errorStatus(error) === 503 && errorCode(error) === 'unavailable';
}

function waitFor(error: unknown): number {
  const seconds = retryAfterSeconds(error);
  return seconds === null ? DEFAULT_WAIT_MS : Math.max(seconds * 1000, SHORTEST_WAIT_MS);
}

async function sendWhenFree(s: UploadRun, image: NewImage, key: string) {
  for (;;) {
    try {
      return await send(s, image, key);
    } catch (error) {
      const wait = waitFor(error);
      if (!isBusy(error) || wait > s.patience.leftMs) throw error;
      s.patience.leftMs -= wait;
      await sleep(wait, new AbortController().signal);
    }
  }
}

async function upload(
  s: UploadRun,
  image: NewImage,
  failed: FailedImage,
  targets: readonly SubmitTarget[],
) {
  const cacheKey = image.aiGenerated ? `${image.id}:ai` : image.id;
  const entry = s.uploads.get(cacheKey) ?? { key: crypto.randomUUID(), uploaded: null };
  s.uploads.set(cacheKey, entry);
  try {
    entry.uploaded ??= await sendWhenFree(s, image, entry.key);
  } catch (error) {
    throw new SubmitError('upload', error, targets, failed);
  }
  if (entry.uploaded.marked && !image.aiGenerated) {
    throw new SubmitError('upload', new MarkedImageError(), targets, failed);
  }
  return entry.uploaded.id;
}

export async function uploadMedia(
  target: MediaTarget,
  input: ComposeInput,
  targets: readonly SubmitTarget[],
) {
  const run: UploadRun = { ...target, patience: { leftMs: WAIT_PER_SAVE_MS } };
  const ids = new Map<string, string>();
  const lists = [input.content, ...input.variants].map((content) => content.images);
  for (const { image, content, index } of distinctImages(lists)) {
    const { file } = image;
    const variant = content === 0 ? null : content - 1;
    const id =
      file === null ? image.id : await upload(run, { ...image, file }, { index, variant }, targets);
    ids.set(image.id, id);
  }
  return ids;
}
