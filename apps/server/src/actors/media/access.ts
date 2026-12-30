import type { Database } from '@kronaut/db';
import {
  MEDIA_URL_MAX_TTL_SECONDS,
  type MediaStore,
  readObject,
  signDownloadPath,
  signMediaPath,
} from '@kronaut/media';
import type { Temporal } from 'temporal-polyfill';
import { ORIGINAL_COLUMNS, originalOf } from '../../records/original-availability/original.ts';

export interface MediaAccess {
  signedUrl(workspaceId: string, assetId: string, ttlSeconds: number): Promise<string>;
  read(workspaceId: string, assetId: string): Promise<Uint8Array>;
}

export interface MediaAccessDeps {
  readonly db: Database;
  readonly store: MediaStore;
  readonly signingKey: Uint8Array;
  readonly mediaBaseUrl: URL;
  readonly clock: () => Temporal.Instant;
}

export type MediaSignerDeps = Pick<MediaAccessDeps, 'signingKey' | 'mediaBaseUrl' | 'clock'>;

export interface MediaSigner {
  sign(storageKey: string, ttlSeconds: number): string;
  signDownload(storageKey: string, ttlSeconds: number, fileName: string): string;
}

function assertTtl(ttlSeconds: number): void {
  if (
    !Number.isSafeInteger(ttlSeconds) ||
    ttlSeconds < 1 ||
    ttlSeconds > MEDIA_URL_MAX_TTL_SECONDS
  ) {
    throw new RangeError(`ttlSeconds must be an integer from 1 to ${MEDIA_URL_MAX_TTL_SECONDS}`);
  }
}

export function createMediaSigner(deps: MediaSignerDeps): MediaSigner {
  const { signingKey } = deps;
  const { origin } = deps.mediaBaseUrl;
  const expiry = (ttlSeconds: number): number => {
    assertTtl(ttlSeconds);
    return Math.floor(deps.clock().epochMilliseconds / 1000) + ttlSeconds;
  };
  return {
    sign: (storageKey, ttlSeconds) =>
      `${origin}${signMediaPath(signingKey, storageKey, expiry(ttlSeconds))}`,
    signDownload: (storageKey, ttlSeconds, fileName) =>
      `${origin}${signDownloadPath(signingKey, storageKey, expiry(ttlSeconds), fileName)}`,
  };
}

export function createMediaAccess(deps: MediaAccessDeps): MediaAccess {
  const signer = createMediaSigner(deps);

  async function readyKey(workspaceId: string, assetId: string): Promise<string> {
    const row = await deps.db.withTenant(workspaceId, { kind: 'system' }, (trx) =>
      trx
        .selectFrom('media_assets')
        .select(['storage_key', ...ORIGINAL_COLUMNS])
        .where('workspace_id', '=', workspaceId)
        .where('id', '=', assetId)
        .executeTakeFirst(),
    );
    if (row === undefined) throw new Error('media asset not found');
    if (originalOf(row) !== 'stored') throw new Error('media asset is not available');
    return row.storage_key;
  }

  return {
    async signedUrl(workspaceId, assetId, ttlSeconds) {
      assertTtl(ttlSeconds);
      return signer.sign(await readyKey(workspaceId, assetId), ttlSeconds);
    },

    async read(workspaceId, assetId) {
      return await readObject(deps.store, await readyKey(workspaceId, assetId));
    },
  };
}
