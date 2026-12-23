import type { Database } from '@kronaut/db';
import { MEDIA_URL_MAX_TTL_SECONDS, type MediaStore, signMediaPath } from '@kronaut/media';
import type { Temporal } from 'temporal-polyfill';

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
  const origin = deps.mediaBaseUrl.origin;
  return {
    sign(storageKey, ttlSeconds) {
      assertTtl(ttlSeconds);
      const nowSeconds = Math.floor(deps.clock().epochMilliseconds / 1000);
      return `${origin}${signMediaPath(deps.signingKey, storageKey, nowSeconds + ttlSeconds)}`;
    },
  };
}

async function readyKey(db: Database, workspaceId: string, assetId: string): Promise<string> {
  const row = await db.withTenant(workspaceId, { kind: 'system' }, (trx) =>
    trx
      .selectFrom('media_assets')
      .select(['storage_key', 'state', 'original_purged_at'])
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', assetId)
      .executeTakeFirst(),
  );
  if (row === undefined) throw new Error('media asset not found');
  if (row.state !== 'ready' || row.original_purged_at !== null) {
    throw new Error('media asset is not available');
  }
  return row.storage_key;
}

export function readReadyMedia({
  db,
  store,
}: Pick<MediaAccessDeps, 'db' | 'store'>): MediaAccess['read'] {
  return async (workspaceId, assetId) => {
    const opened = await store.open(await readyKey(db, workspaceId, assetId));
    if (opened === null) throw new Error('media object is missing');
    const chunks: Buffer[] = [];
    for await (const chunk of opened.stream) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }
    const bytes = Buffer.concat(chunks);
    if (bytes.byteLength !== opened.size) throw new Error('media object changed while reading');
    return new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  };
}

export function createMediaAccess(deps: MediaAccessDeps): MediaAccess {
  const signer = createMediaSigner(deps);

  return {
    async signedUrl(workspaceId, assetId, ttlSeconds) {
      assertTtl(ttlSeconds);
      return signer.sign(await readyKey(deps.db, workspaceId, assetId), ttlSeconds);
    },

    read: readReadyMedia(deps),
  };
}
