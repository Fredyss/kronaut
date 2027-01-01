import { createHash } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import {
  MEDIA_IMAGE_MAX_BYTES,
  type MediaStore,
  ReencodeError,
  reencodeImage,
  storageKey,
} from '@kronaut/media';
import { sql } from 'kysely';
import { lockStorageKeys } from '../../records/original-availability/key-lock.ts';
import { shownOriginal } from '../../records/original-availability/original.ts';
import { MEDIA_ASSET_COLUMNS, type MediaAssetDto, toMediaAssetDto } from './dto.ts';
import { MediaError, type MediaErrorCode } from './errors.ts';
import { holdPicturesOf } from './labelled.ts';
import { type MediaRecorder, recordMedia, recordReupload } from './media-audit.ts';
import type { IsStored } from './same-file.ts';
import { type ImageFormat, type SniffedImage, sniffImage } from './sniff/sniff.ts';

const ORIGINAL_NAME_MAX = 255;

export interface PrepareImageInput {
  readonly bytes: Uint8Array;
  readonly filename?: string;
}

export interface PreparedImage {
  readonly master: Uint8Array;
  readonly image: SniffedImage;
  readonly sha256: Buffer;
  readonly sourceSha256: Buffer;
  readonly originalName: string | null;
}

function sha256(bytes: Uint8Array): Buffer {
  return createHash('sha256').update(bytes).digest();
}

export function originalName(filename: string | undefined): string | null {
  if (filename === undefined) return null;
  const name = filename.normalize('NFC');
  if (name === '' || [...name].length > ORIGINAL_NAME_MAX) {
    throw new MediaError('invalid_request', 'filename must be 1 to 255 characters');
  }
  if (/\p{Cc}/u.test(name)) {
    throw new MediaError('invalid_request', 'filename must not contain control characters');
  }
  return name;
}

const UNUSABLE: Readonly<Record<ReencodeError['kind'], readonly [MediaErrorCode, string]>> = {
  too_many_pixels: ['invalid_request', 'image exceeds 50 megapixels'],
  undecodable: ['invalid_request', 'image is corrupt or truncated'],
  too_large: ['payload_too_large', 'image exceeds 8 MiB once it is encoded for publishing'],
};

async function reencode(bytes: Uint8Array, format: ImageFormat): Promise<Uint8Array> {
  try {
    return (await reencodeImage(bytes, format)).bytes;
  } catch (error) {
    if (!(error instanceof ReencodeError)) throw error;
    throw new MediaError(...UNUSABLE[error.kind]);
  }
}

function sniffMaster(master: Uint8Array, format: ImageFormat): SniffedImage {
  const sniffed = sniffImage(master);
  if (!sniffed.ok || sniffed.image.format !== format) {
    throw new Error(`re-encoded master is not a valid ${format} file`);
  }
  return sniffed.image;
}

export async function prepareImage(
  input: PrepareImageInput,
  isStored: IsStored,
): Promise<PreparedImage> {
  if (input.bytes.byteLength > MEDIA_IMAGE_MAX_BYTES) {
    throw new MediaError('payload_too_large', 'image exceeds 8 MiB');
  }
  const name = originalName(input.filename);
  const sniffed = sniffImage(input.bytes);
  if (!sniffed.ok) {
    throw sniffed.reason === 'unsupported'
      ? new MediaError('unsupported_media_type', 'only JPEG, PNG and WebP images are accepted')
      : new MediaError('invalid_request', 'image is corrupt or truncated');
  }
  const { format } = sniffed.image;
  const sourceSha256 = sha256(input.bytes);
  const asIs = await isStored(sourceSha256);
  const master = asIs ? input.bytes : await reencode(input.bytes, format);
  return {
    master,
    image: sniffMaster(master, format),
    sha256: asIs ? sourceSha256 : sha256(master),
    sourceSha256,
    originalName: name,
  };
}

export function drawnImage(master: Uint8Array, name: string): PreparedImage {
  const digest = sha256(master);
  return {
    master,
    image: sniffMaster(master, 'jpeg'),
    sha256: digest,
    sourceSha256: digest,
    originalName: originalName(name),
  };
}

export function grantAiLock(aiGenerated: boolean, aiLocked = false) {
  return sql<boolean>`(${aiLocked} OR (${aiGenerated} AND app_actor_id('grant') IS NOT NULL))`;
}

export interface IngestTarget {
  readonly workspaceId: string;
  readonly aiGenerated: boolean;
  readonly aiLocked?: boolean;
  readonly recorder: MediaRecorder;
}

export async function ingestImage(
  trx: TenantDb,
  store: MediaStore,
  { workspaceId, aiGenerated, aiLocked = false, recorder }: IngestTarget,
  prepared: PreparedImage,
): Promise<MediaAssetDto> {
  const { master, image, sha256: digest } = prepared;
  const key = storageKey(workspaceId, digest);
  await lockStorageKeys(trx, [key]);

  await store.put(key, master, digest);

  const inserted = await trx
    .insertInto('media_assets')
    .values({
      workspace_id: workspaceId,
      kind: 'image',
      state: 'ready',
      storage_key: key,
      source_sha256: prepared.sourceSha256,
      sha256: digest,
      mime: image.mime,
      bytes: master.byteLength,
      width: image.width,
      height: image.height,
      original_name: prepared.originalName,
      ai_generated: aiGenerated,
      ai_locked: grantAiLock(aiGenerated, aiLocked),
      uploaded_by_user_id: sql<string | null>`app_actor_id('user')`,
      uploaded_by_grant_id: sql<string | null>`app_actor_id('grant')`,
    })
    .onConflict((oc) => oc.column('storage_key').doNothing())
    .returning(MEDIA_ASSET_COLUMNS)
    .executeTakeFirst();
  if (inserted !== undefined) {
    if (aiGenerated) {
      await recordMedia(trx, recorder, { workspaceId, mediaId: inserted.id }, 'media.ai_marked');
    }
    return toMediaAssetDto(inserted);
  }
  return await reuseImage(trx, { workspaceId, aiGenerated, aiLocked, recorder }, key);
}

async function reuseImage(
  trx: TenantDb,
  { workspaceId, aiGenerated, aiLocked = false, recorder }: IngestTarget,
  key: string,
): Promise<MediaAssetDto> {
  const existing = await trx
    .selectFrom('media_assets')
    .select([...MEDIA_ASSET_COLUMNS, 'ai_locked', 'deleted_at'])
    .where('workspace_id', '=', workspaceId)
    .where('storage_key', '=', key)
    // Not FOR UPDATE: a draft that uses the image holds its row, and may be waiting for this key.
    .forNoKeyUpdate()
    .executeTakeFirstOrThrow();
  const there = existing.deleted_at === null && shownOriginal(existing) === 'stored';
  if (there && !aiGenerated) return toMediaAssetDto(existing);
  if (aiGenerated) await holdPicturesOf(trx, workspaceId, existing.id);
  const restored = await trx
    .updateTable('media_assets')
    .set({
      deleted_at: null,
      original_purged_at: null,
      damaged_at: null,
      ai_generated: existing.ai_generated || aiGenerated,
      ai_locked: sql<boolean>`ai_locked OR ${grantAiLock(aiGenerated, aiLocked)}`,
      updated_at: sql<Date>`now()`,
    })
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', existing.id)
    .returning([...MEDIA_ASSET_COLUMNS, 'ai_locked'])
    .executeTakeFirstOrThrow();
  const target = { workspaceId, mediaId: existing.id };
  const recorders = { restore: recorder, mark: recorder };
  await recordReupload(trx, recorders, target, { before: existing, after: restored });
  return toMediaAssetDto(restored);
}
