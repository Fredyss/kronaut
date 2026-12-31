import { type Client, mediaUpload } from '@kronaut/sdk';
import { toBase64 } from '../../../base/api/file-bytes.ts';
import { freshPatience, type Patience, whenFree } from '../../../base/api/when-free.ts';
import { distinctImages } from '../content/contents.ts';
import type { ComposeImage, ComposeInput } from './compose-input.ts';
import {
  type FailedImage,
  MarkedImageError,
  RepeatedImageError,
  SubmitError,
  type SubmitTarget,
} from './submit-error.ts';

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
  readonly patience: Patience;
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
    entry.uploaded ??= await whenFree(s.patience, () => send(s, image, entry.key));
  } catch (error) {
    throw new SubmitError('upload', error, targets, failed);
  }
  if (entry.uploaded.marked && !image.aiGenerated) {
    throw new SubmitError('upload', new MarkedImageError(), targets, failed);
  }
  return entry.uploaded.id;
}

type MediaIds = ReadonlyMap<string, string>;

function refuseRepeated(
  lists: readonly (readonly ComposeImage[])[],
  ids: MediaIds,
  targets: readonly SubmitTarget[],
): void {
  for (const [content, images] of lists.entries()) {
    const media = images.map((image) => ids.get(image.id));
    const index = media.findIndex((id, at) => media.indexOf(id) < at);
    if (index === -1) continue;
    const cause = new RepeatedImageError(media.indexOf(media[index]));
    const variant = content === 0 ? null : content - 1;
    throw new SubmitError('upload', cause, targets, { index, variant });
  }
}

export async function uploadMedia(
  target: MediaTarget,
  input: ComposeInput,
  targets: readonly SubmitTarget[],
) {
  const run: UploadRun = { ...target, patience: freshPatience() };
  const ids = new Map<string, string>();
  const lists = [input.content, ...input.variants].map((content) => content.images);
  for (const { image, content, index } of distinctImages(lists)) {
    const { file } = image;
    const variant = content === 0 ? null : content - 1;
    const id =
      file === null ? image.id : await upload(run, { ...image, file }, { index, variant }, targets);
    ids.set(image.id, id);
  }
  refuseRepeated(lists, ids, targets);
  return ids;
}
