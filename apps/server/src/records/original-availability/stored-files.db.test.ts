import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { type FileCheck, type MediaStore, storageKey } from '@kronaut/media';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  db,
  fixture,
  owner,
  SYSTEM,
  startHarness,
  stopHarness,
  workspaceId,
} from '../../steps/publish/testing/harness.ts';
import { advisoryLock, lockWaiters, whileHeld } from '../../testing/lock-wait.ts';
import {
  checkFile,
  checkOriginals,
  damagedAmong,
  markedOriginals,
  readStored,
  type StoredFile,
  type StoredFilesDeps,
  stillDamaged,
} from './stored-files.ts';

const BYTES = Buffer.from('the picture');
const OTHER = Buffer.from('the pixture');

let test: TestDatabase;
let deps: StoredFilesDeps;
const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-stored-files');
  deps = { db, store: fixture.store, logger: logger as never };
});

afterEach(() => vi.clearAllMocks());

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

async function storedImage() {
  const { assetId } = await fixture.storeImage(BYTES);
  const { storage_key: key } = await rowOf(assetId);
  return { assetId, key };
}

function rowOf(assetId: string) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('media_assets')
      .select(['storage_key', 'damaged_at'])
      .where('id', '=', assetId)
      .executeTakeFirstOrThrow(),
  );
}

async function damage(key: string) {
  await fixture.store.delete(key);
  await fixture.store.putUnchecked(key, OTHER);
}

async function putBack(key: string) {
  await fixture.store.delete(key);
  await fixture.store.putUnchecked(key, BYTES);
}

const look = (mediaIds: readonly string[], using = deps) =>
  checkOriginals(using, { workspaceId, mediaIds });
const marked = async (assetId: string) => (await rowOf(assetId)).damaged_at;

// Answers as told, one answer for each look, and then as the real one does.
function answering(...answers: readonly FileCheck[]) {
  const waiting = [...answers];
  const check: MediaStore['check'] = async (...args) =>
    waiting.shift() ?? (await fixture.store.check(...args));
  const spy = vi.fn(check);
  return { spy, using: { ...deps, store: { ...fixture.store, check: spy } } };
}

describe('the originals of a post', () => {
  it('are good and stay unmarked while their files are what the rows say', async () => {
    const { assetId } = await storedImage();
    expect(await look([assetId])).toBe('good');
    expect(await look([])).toBe('good');
    expect(await marked(assetId)).toBeNull();
    expect(logger.error).not.toHaveBeenCalled();
  });

  it('are marked and reported once when a file has other bytes', async () => {
    const { assetId, key } = await storedImage();
    await damage(key);
    expect(await look([assetId])).toBe('damaged');
    const first = await marked(assetId);
    expect(first).toBeInstanceOf(Date);
    expect(await look([assetId])).toBe('damaged');
    expect(await marked(assetId)).toEqual(first);
    expect(logger.error).toHaveBeenCalledTimes(1);
  });

  it('are marked when a file is missing, and lose the mark once it is back', async () => {
    const { assetId, key } = await storedImage();
    await fixture.store.delete(key);
    expect(await look([assetId])).toBe('away');
    expect(await marked(assetId)).toBeInstanceOf(Date);
    await putBack(key);
    expect(await look([assetId])).toBe('good');
    expect(await marked(assetId)).toBeNull();
  });

  it('name other bytes first when another file is only away', async () => {
    const missing = await storedImage();
    const damaged = await storedImage();
    await fixture.store.delete(missing.key);
    await damage(damaged.key);
    expect(await look([missing.assetId, damaged.assetId])).toBe('damaged');
  });

  it('are away without a mark when the row names no file to look at', async () => {
    const { assetId } = await storedImage();
    await owner.withActor(SYSTEM, (trx) =>
      sql`update media_assets set state = 'processing' where id = ${assetId}`.execute(trx),
    );
    expect(await look([assetId])).toBe('away');
    expect(await look([randomUUID()])).toBe('away');
    expect(await marked(assetId)).toBeNull();
  });
});

describe('a mark', () => {
  it('is not set for a file that was put back since the first look', async () => {
    const { assetId } = await storedImage();
    const { using, spy } = answering({ state: 'damaged' });
    expect(await look([assetId], using)).toBe('good');
    expect(spy).toHaveBeenCalledTimes(2);
    expect(await marked(assetId)).toBeNull();
    expect(logger.error).not.toHaveBeenCalled();
  });

  it('is looked at again before it holds anything up, and files without one are not read', async () => {
    const back = await storedImage();
    const still = await storedImage();
    const fine = await storedImage();
    await fixture.store.delete(back.key);
    await damage(still.key);
    await look([back.assetId]);
    await look([still.assetId]);
    await putBack(back.key);
    const { using, spy } = answering();
    const mediaIds = [back.assetId, still.assetId, fine.assetId];
    const ask = () =>
      db.withTenant(workspaceId, SYSTEM, (trx) =>
        stillDamaged(trx, using.store, { workspaceId, mediaIds }),
      );
    expect(await ask()).toEqual(new Set([still.assetId]));
    expect(await marked(back.assetId)).toBeNull();
    expect(await marked(still.assetId)).toBeInstanceOf(Date);
    expect(spy.mock.calls.map(([key]) => key).sort()).toEqual([back.key, still.key].sort());
    expect(await ask()).toEqual(new Set([still.assetId]));
    expect(spy).toHaveBeenCalledTimes(3);
  });
});

describe('the bytes of a stored file', () => {
  const sha256 = createHash('sha256').update(BYTES).digest();
  const read = (storage_key: string, marked: boolean, using = deps) =>
    readStored(
      using,
      { workspaceId, kind: 'original' },
      { storage_key, sha256, bytes: String(BYTES.length), marked },
    );

  it('take the mark away when they are what was saved', async () => {
    const { assetId, key } = await storedImage();
    await damage(key);
    expect(await read(key, false)).toBeNull();
    expect(await marked(assetId)).toBeInstanceOf(Date);
    await putBack(key);
    expect(Buffer.from((await read(key, true)) ?? [])).toEqual(BYTES);
    expect(await marked(assetId)).toBeNull();
  });

  it('are read once when the row already says what the read finds', async () => {
    const { key } = await storedImage();
    const { using, spy } = answering();
    expect(await read(key, false, using)).not.toBeNull();
    await damage(key);
    expect(await read(key, true, using)).toBeNull();
    expect(spy).not.toHaveBeenCalled();
    expect(logger.error).not.toHaveBeenCalled();
  });
});

describe('a damaged file that many people look at', () => {
  async function markedImage() {
    const { assetId, key } = await storedImage();
    await fixture.store.delete(key);
    await look([assetId]);
    const ref = { workspaceId, mediaIds: [assetId] };
    const files = await db.withTenant(workspaceId, SYSTEM, (trx) => markedOriginals(trx, ref));
    return { assetId, key, marked: files };
  }

  it('is read outside a transaction while it is damaged', async () => {
    const { assetId, marked } = await markedImage();
    const tenant = vi.fn();
    const answer = await damagedAmong({ tenant }, fixture.store, { workspaceId, marked });
    expect(answer).toEqual(new Set([assetId]));
    expect(tenant).not.toHaveBeenCalled();
  });

  it('loses its mark once it is good, and is then read by one of them only', async () => {
    const { assetId, key, marked: files } = await markedImage();
    await putBack(key);
    const { using, spy } = answering();
    const tenant = <T>(work: (trx: TenantDb) => Promise<T>) =>
      db.withTenant(workspaceId, SYSTEM, work);
    const ask = () => damagedAmong({ tenant }, using.store, { workspaceId, marked: files });
    const answers = await whileHeld(
      owner,
      advisoryLock(`media_key:${key}`),
      () => Promise.all([ask(), ask(), ask()]),
      () => vi.waitFor(async () => expect(await lockWaiters(owner)).toBe(3)),
    );
    expect(answers).toEqual([new Set(), new Set(), new Set()]);
    expect(await marked(assetId)).toBeNull();
    expect(spy).toHaveBeenCalledTimes(4);
  });
});

describe('the other stored files', () => {
  async function thumbnail(): Promise<{ id: string; key: string }> {
    const { assetId: media_asset_id } = await storedImage();
    const key = storageKey(workspaceId, randomBytes(32));
    const { id } = await db.withTenant(workspaceId, SYSTEM, (trx) =>
      trx
        .insertInto('media_renditions')
        .values({
          ...{ workspace_id: workspaceId, media_asset_id, purpose: 'thumb_768' },
          ...{ transform_hash: randomBytes(32), storage_key: key, sha256: randomBytes(32) },
          ...{ mime: 'image/webp', bytes: '3' },
        })
        .returning('id')
        .executeTakeFirstOrThrow(),
    );
    return { id, key };
  }

  async function logo(): Promise<{ id: string; key: string }> {
    const key = `${storageKey(workspaceId, randomBytes(32))}.png`;
    const { rows } = await owner.withActor(SYSTEM, (trx) =>
      sql<{ id: string }>`
        with brand as (
          insert into brands (workspace_id, name, slug) values (${workspaceId}, 'Brand', 'brand') returning id
        )
        insert into brand_logos (workspace_id, brand_id, storage_key, sha256, bytes, width, height)
        select ${workspaceId}, id, ${key}, ${randomBytes(32)}, 3, 1, 1 from brand returning id
      `.execute(trx),
    );
    return { id: rows[0]?.id ?? '', key };
  }

  it.each([
    ['thumbnail', 'media_renditions', thumbnail],
    ['logo', 'brand_logos', logo],
  ] as const)('can be marked and unmarked: a %s', async (kind, table, insert) => {
    const { id, key } = await insert();
    const file: StoredFile = { workspaceId, kind, key, sha256: randomBytes(32), marked: false };
    const mark = async () => {
      const { rows } = await owner.withActor(SYSTEM, (trx) =>
        sql<{ damaged_at: Date | null }>`
          select damaged_at from ${sql.table(table)} where id = ${id}`.execute(trx),
      );
      return rows[0]?.damaged_at;
    };
    expect(await checkFile(deps, file)).toBe('away');
    expect(await mark()).toBeInstanceOf(Date);
    const { using } = answering({ state: 'good' }, { state: 'good' });
    expect(await checkFile(using, { ...file, marked: true })).toBe('good');
    expect(await mark()).toBeNull();
  });
});
