import { randomBytes } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { type MediaStore, storageKey } from '@kronaut/media';
import { putBytes } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { runExport } from './run.ts';
import {
  addMediaFile,
  type ExportsDb,
  putFile,
  sha256,
  startExports,
  type Tenant,
} from './testing/setup.ts';
import { readZip, type ZipContent } from './testing/zip.ts';

const FILE = Buffer.from('one picture');

let test: TestDatabase;
let exports: ExportsDb;
let tenant: Tenant;
let mediaId: string;
let count = 0;

beforeAll(async () => {
  test = await startTestDatabase();
  exports = await startExports(test);
});

afterAll(async () => {
  await exports?.stop();
  await test?.stop();
});

beforeEach(async () => {
  tenant = await exports.tenant(`files-${++count}`);
  mediaId = await addMediaFile(exports, tenant.workspaceId, FILE);
});

async function exported(store: MediaStore = exports.store): Promise<ZipContent> {
  const ref = await exports.request(tenant);
  expect(await runExport({ ...exports.deps, store }, ref, { final: false })).toBe('ready');
  return await readZip(exports.files, ref.id);
}

async function clearedVideo(picture: Buffer, hash = sha256(picture)) {
  const id = await addMediaFile(exports, tenant.workspaceId, null, 'video/mp4');
  const poster = storageKey(tenant.workspaceId, randomBytes(32));
  await putFile(exports, poster, picture);
  await exports.query(sql`update media_assets set original_purged_at = now() where id = ${id}`);
  await exports.query(sql`
    insert into media_renditions
      (workspace_id, media_asset_id, purpose, transform_hash, storage_key, sha256, mime, bytes)
    values (${tenant.workspaceId}, ${id}, 'thumb_768', ${randomBytes(32)}, ${poster},
            ${hash}, 'image/webp', ${picture.length})`);
  return { id, poster };
}

async function addLogo(data: Buffer): Promise<string> {
  const key = `${randomBytes(32).toString('hex')}.png`;
  await putFile(exports, key, data);
  const [logo] = await exports.query(sql<{ id: string }>`
    with brand as (
      insert into brands (workspace_id, name, slug) values (${tenant.workspaceId}, 'Bakery', 'bakery')
      returning id)
    insert into brand_logos (workspace_id, brand_id, storage_key, sha256, bytes, width, height)
    select ${tenant.workspaceId}, id, ${key}, ${sha256(data)}, ${data.length}, 1, 1 from brand
    returning id`);
  if (logo === undefined) throw new Error('no logo');
  return logo.id;
}

async function overwrite(table: 'media_assets' | 'brand_logos', id: string): Promise<void> {
  const [row] = await exports.query(sql<{ storage_key: string }>`
    select storage_key from ${sql.table(table)} where id = ${id}`);
  if (row === undefined) throw new Error('no row');
  await exports.store.delete(row.storage_key);
  await putBytes(exports.store, row.storage_key, Buffer.from('other bytes'));
}

async function marked(table: 'media_assets' | 'brand_logos'): Promise<string[]> {
  const rows = await exports.query(sql<{ id: string }>`
    select id from ${sql.table(table)}
     where workspace_id = ${tenant.workspaceId} and damaged_at is not null`);
  return rows.map((row) => row.id);
}

describe('the files of an export', () => {
  it.each([
    ['image/jpeg', 'jpg'],
    ['image/png', 'png'],
    ['image/webp', 'webp'],
    ['video/mp4', 'mp4'],
  ])('names a file of type %s with the extension %s', async (mime, extension) => {
    const id = await addMediaFile(exports, tenant.workspaceId, FILE, mime);
    expect((await exported()).bytes(`media/${id}.${extension}`)).toEqual(FILE);
  });

  it('lists a file that was removed meanwhile, and still succeeds', async () => {
    const lost = await addMediaFile(exports, tenant.workspaceId, null);
    const zip = await exported();
    expect(zip.manifest().missing).toEqual([lost]);
    expect(zip.names).toContain(`media/${mediaId}.png`);
    expect(zip.names.filter((name) => name.includes(lost))).toEqual([]);
  });

  it('lists a cleared video as cleared, not as missing, and takes its thumbnail', async () => {
    const picture = Buffer.from('the first frame');
    const { id: video, poster } = await clearedVideo(picture);
    const zip = await exported();
    expect(zip.manifest()).toMatchObject({ cleared: [video], missing: [] });
    expect(zip.bytes(`thumbnails/${video}.webp`)).toEqual(picture);
    expect(zip.names).not.toContain(`media/${video}.mp4`);

    await exports.store.delete(poster);
    expect((await exported()).manifest()).toMatchObject({ cleared: [video], missing: [] });
  });

  it('lists a photo and a logo with other bytes as missing, marks them, and takes the rest', async () => {
    const photo = await addMediaFile(exports, tenant.workspaceId, Buffer.from('a whole photo'));
    await overwrite('media_assets', photo);
    const logo = await addLogo(Buffer.from('a whole logo'));
    await overwrite('brand_logos', logo);
    const zip = await exported();
    expect(zip.manifest().missing).toEqual([photo, logo]);
    expect(zip.names).not.toContain(`media/${photo}.png`);
    expect(zip.names).not.toContain(`logos/${logo}.png`);
    expect(zip.bytes(`media/${mediaId}.png`)).toEqual(FILE);
    expect(await marked('media_assets')).toEqual([photo]);
    expect(await marked('brand_logos')).toEqual([logo]);
  });

  it('leaves out a thumbnail with other bytes, and lists its video as cleared', async () => {
    const { id: video } = await clearedVideo(Buffer.from('other bytes'), randomBytes(32));
    const zip = await exported();
    expect(zip.manifest()).toMatchObject({ cleared: [video], missing: [] });
    expect(zip.names).not.toContain(`thumbnails/${video}.webp`);
  });

  it('takes a marked file that is good again, and takes the mark away', async () => {
    await exports.query(sql`update media_assets set damaged_at = now() where id = ${mediaId}`);
    const zip = await exported();
    expect(zip.manifest().missing).toEqual([]);
    expect(zip.bytes(`media/${mediaId}.png`)).toEqual(FILE);
    expect(await marked('media_assets')).toEqual([]);
  });

  it('lists a file that could not be read to the end, though it opens', async () => {
    const cause = new Error('read error');
    const zip = await exported({ ...exports.store, check: async () => ({ state: 'away', cause }) });
    expect(zip.manifest().missing).toEqual([mediaId]);
    expect(zip.names).not.toContain(`media/${mediaId}.png`);
  });
});
