import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type Actor, createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { MediaStore } from '@kronaut/media';
import { sql } from 'kysely';
import pino from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import type { MediaJob } from '../../../infrastructure/jobs/media-jobs.ts';
import { findMediaAsset } from '../dto.ts';
import { mediaGetRoute } from '../routes.ts';
import type { Staging } from '../staging.ts';
import {
  asUser,
  type MediaCall,
  type MediaDb,
  mediaTrail,
  stagingUnder,
  startMediaDb,
  type Tenant,
  uuidOf,
} from '../testing/db.ts';
import { type MediaProcessDeps, runMediaProcess } from './process.ts';
import { VIDEO_PART_SIZE } from './upload.ts';
import { videoUploadRoute } from './upload-routes.ts';

// Any conversion fails with these, so a video that still gets through was not converted.
const NO_TOOLS = { ffmpeg: './no-ffmpeg', ffprobe: './no-ffprobe' };
const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;
const CLI: Actor = { kind: 'cli' };

let test: TestDatabase;
let fx: MediaDb;
let owner: Database;
let staging: Staging;
let deps: MediaProcessDeps;
let a: Tenant;
let b: Tenant;
let samples: string;

interface Upload {
  readonly mediaId: string;
  readonly job: MediaJob;
  readonly key: string;
}

interface Row {
  state: string;
  rejected_reason: string | null;
  duplicate_of_id: string | null;
  storage_key: string;
  mime: string | null;
  bytes: string | null;
  width: number | null;
  height: number | null;
  duration_ms: number | null;
  frame_rate_milli: number | null;
  source_sha256: Buffer | null;
  ai_generated: boolean;
  deleted_at: Date | null;
  original_purged_at: Date | null;
  damaged_at: Date | null;
}

function ffmpeg(args: string[]): void {
  const result = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args]);
  if (result.status !== 0) throw new Error(`ffmpeg failed: ${result.stderr.toString()}`);
}

async function video(
  name: string,
  seconds: number,
  frequency: number,
  picture = 'testsrc2',
): Promise<Uint8Array> {
  const out = join(samples, `${name}.mp4`);
  ffmpeg([
    ...['-f', 'lavfi', '-i', `${picture}=size=640x360:rate=30:duration=${seconds}`],
    ...['-f', 'lavfi', '-i', `sine=frequency=${frequency}:duration=${seconds}`],
    ...['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', out],
  ]);
  return new Uint8Array(await readFile(out));
}

async function audioOnly(): Promise<Uint8Array> {
  const out = join(samples, 'audio.mp4');
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:duration=4', '-c:a', 'aac', out]);
  return new Uint8Array(await readFile(out));
}

beforeAll(async () => {
  if (!hasFfmpeg) return;
  test = await startTestDatabase();
  fx = await startMediaDb(test, 'process', { staging: stagingUnder });
  ({ a, b, staging } = fx);
  owner = createDatabase({ connectionString: test.ownerUrl });
  await installJobQueue(test.ownerUrl, owner);
  samples = await mkdtemp(join(tmpdir(), 'kronaut-process-samples-'));
  deps = { db: fx.db, store: fx.store, staging, logger: pino({ level: 'silent' }) };
});

afterAll(async () => {
  await owner?.destroy();
  await fx?.stop();
  await test?.stop();
  if (samples !== undefined) await rm(samples, { recursive: true, force: true });
});

async function send(
  tenant: Tenant,
  method: 'POST' | 'PUT',
  path: string,
  options: MediaCall = {},
): Promise<unknown> {
  const response = await fx.call(tenant, method, path, options);
  expect(response.ok).toBe(true);
  return await response.json();
}

async function createUpload(
  tenant: Tenant,
  bytes: number,
  aiGenerated = false,
  as: Pick<MediaCall, 'auth'> = {},
) {
  const body = { kind: 'video', bytes, mime: 'video/mp4', aiGenerated };
  return videoUploadRoute.response.parse(
    await send(tenant, 'POST', 'media/uploads', { ...as, body }),
  );
}

function asOwner<T>(fn: Parameters<Database['withActor']>[1]) {
  return owner.withActor(CLI, fn) as Promise<T>;
}

async function row(id: string): Promise<Row> {
  return await asOwner<Row>(async (trx) =>
    trx.selectFrom('media_assets').selectAll().where('id', '=', id).executeTakeFirstOrThrow(),
  );
}

async function upload(
  tenant: Tenant,
  data: Uint8Array,
  aiGenerated = false,
  as: Pick<MediaCall, 'auth'> = {},
): Promise<Upload> {
  const { media } = await createUpload(tenant, data.byteLength, aiGenerated, as);
  for (let part = 1; (part - 1) * VIDEO_PART_SIZE < data.byteLength; part++) {
    const chunk = data.subarray((part - 1) * VIDEO_PART_SIZE, part * VIDEO_PART_SIZE);
    await send(tenant, 'PUT', `media/${media.id}/parts/${part}`, { ...as, body: chunk });
  }
  await send(tenant, 'POST', `media/${media.id}/complete`, as);
  const id = uuidOf(media);
  return {
    mediaId: media.id,
    job: { workspaceId: tenant.workspaceId, id },
    key: (await row(id)).storage_key,
  };
}

async function restage(key: string, data: Uint8Array, sizes: number[]): Promise<void> {
  await staging.remove(key);
  let offset = 0;
  for (const [index, size] of sizes.entries()) {
    const temp = await staging.receive(data.subarray(offset, offset + size));
    await staging.place(temp, key, index + 1);
    offset += size;
  }
  await staging.place(await staging.receive(data.subarray(offset)), key, sizes.length + 1);
}

async function expectGone(key: string): Promise<void> {
  await expect(stat(staging.directory(key))).rejects.toMatchObject({ code: 'ENOENT' });
}

async function fileOf(key: string): Promise<Uint8Array> {
  const opened = await fx.store.open(key);
  if (opened === null) throw new Error('no such file');
  const chunks: Buffer[] = [];
  for await (const chunk of opened.stream) chunks.push(Buffer.from(chunk));
  return new Uint8Array(Buffer.concat(chunks));
}

async function clear(id: string, key: string): Promise<void> {
  await asOwner((trx) =>
    sql`update media_assets set original_purged_at = now() where id = ${id}`.execute(trx),
  );
  await fx.store.delete(key);
}

async function expectRejected(data: Uint8Array, reason: string): Promise<void> {
  const { job, key } = await upload(a, data);
  expect(await runMediaProcess(deps, job)).toBe('rejected');
  expect(await row(job.id)).toMatchObject({ state: 'rejected', rejected_reason: reason });
  await expectGone(key);
}

describe.skipIf(!hasFfmpeg)('media process', () => {
  it('converts a video split over many parts into a ready master with a poster', async () => {
    const data = await video('happy', 4, 440, 'smptebars');
    const { mediaId, job, key } = await upload(a, data);
    const step = Math.ceil(data.byteLength / 12);
    await restage(
      key,
      data,
      Array.from({ length: 11 }, () => step),
    );
    expect(await runMediaProcess(deps, job)).toBe('ready');
    const ready = await row(job.id);
    expect(ready).toMatchObject({
      state: 'ready',
      mime: 'video/mp4',
      width: 640,
      height: 360,
      rejected_reason: null,
    });
    expect(Number(ready.bytes)).toBeGreaterThan(0);
    expect(ready.duration_ms).toBeGreaterThan(3900);
    expect(ready.duration_ms).toBeLessThan(4200);
    expect(ready.frame_rate_milli).toBe(30_000);
    const dto = await fx.db.withTenant(a.workspaceId, asUser(a), (trx) =>
      findMediaAsset(trx, a.workspaceId, job.id),
    );
    expect(dto).toMatchObject({ kind: 'video', durationMs: ready.duration_ms, frameRate: 30 });
    expect(ready.source_sha256).toEqual(createHash('sha256').update(data).digest());
    expect(await fx.store.has(ready.storage_key)).toBe(true);
    const renditions = await asOwner<{ purpose: string; mime: string; storage_key: string }[]>(
      (trx) =>
        trx
          .selectFrom('media_renditions')
          .select(['purpose', 'mime', 'storage_key'])
          .where('media_asset_id', '=', job.id)
          .execute(),
    );
    expect(renditions).toMatchObject([{ purpose: 'thumb_768', mime: 'image/webp' }]);
    expect(await fx.store.has(renditions[0]?.storage_key ?? '')).toBe(true);
    const read = await fx.call(a, 'GET', `media/${mediaId}`);
    const shown = mediaGetRoute.response.parse(await read.json());
    expect(shown.playUrl).toContain(ready.storage_key);
    expect(shown.previewUrl).toContain(renditions[0]?.storage_key);
    await expectGone(key);
  });

  it('gives two videos that open on the same picture a poster each', async () => {
    const jobs: MediaJob[] = [];
    for (const [name, frequency] of [
      ['twin-a', 1000],
      ['twin-b', 1200],
    ] as const) {
      const { job } = await upload(a, await video(name, 4, frequency));
      expect(await runMediaProcess(deps, job)).toBe('ready');
      jobs.push(job);
    }
    const posters = await asOwner<{ sha256: Buffer; storage_key: string }[]>((trx) =>
      trx
        .selectFrom('media_renditions')
        .select(['sha256', 'storage_key'])
        .where(
          'media_asset_id',
          'in',
          jobs.map((job) => job.id),
        )
        .execute(),
    );
    expect(posters).toHaveLength(2);
    expect(posters[0]?.sha256).toEqual(posters[1]?.sha256);
    expect(posters[0]?.storage_key).not.toBe(posters[1]?.storage_key);
    for (const poster of posters) expect(await fx.store.has(poster.storage_key)).toBe(true);
  });

  it('rejects a video under 3 s as video_too_short', async () => {
    await expectRejected(await video('short', 2, 440), 'video_too_short');
  });

  it('rejects an audio-only mp4 as video_stream_missing', async () => {
    await expectRejected(await audioOnly(), 'video_stream_missing');
  });

  it('rejects zeroed bytes as video_unreadable', async () => {
    await expectRejected(new Uint8Array(64 * 1024), 'video_unreadable');
  });

  it('rejects a second upload of the same video as a duplicate of the first', async () => {
    const data = await video('dupe', 4, 500);
    const first = await upload(a, data);
    expect(await runMediaProcess(deps, first.job)).toBe('ready');
    const second = await upload(a, data);
    expect(await runMediaProcess(deps, second.job)).toBe('duplicate');
    expect(await row(second.job.id)).toMatchObject({
      state: 'rejected',
      rejected_reason: 'video_duplicate',
      duplicate_of_id: first.job.id,
    });
    expect((await row(first.job.id)).state).toBe('ready');
    expect(await mediaTrail(fx.db, a, first.job.id)).toEqual([]);
    await expectGone(second.key);
  });

  it('revives a soft-deleted original and keeps the AI mark sticky', async () => {
    const data = await video('revive', 4, 600);
    const first = await upload(b, data);
    expect(await runMediaProcess(deps, first.job)).toBe('ready');
    await asOwner(async (trx) =>
      sql`update media_assets set deleted_at = now() where id = ${first.job.id}`.execute(trx),
    );
    const second = await upload(b, data, true);
    expect(await runMediaProcess(deps, second.job)).toBe('duplicate');
    expect(await row(first.job.id)).toMatchObject({
      state: 'ready',
      deleted_at: null,
      ai_generated: true,
    });
    expect((await row(second.job.id)).duplicate_of_id).toBe(first.job.id);
    const by = { actor_kind: 'user', actor_id: b.userId, sponsor_user_id: null };
    expect(await mediaTrail(fx.db, b, first.job.id)).toEqual([
      { action: 'media.ai_marked', ...by, surface: 'worker', has_request: false },
      { action: 'media.restored', ...by, surface: 'worker', has_request: false },
    ]);
    expect(await mediaTrail(fx.db, b, second.job.id)).toEqual([
      { action: 'media.ai_marked', ...by, surface: 'ui', has_request: true },
    ]);
  });

  it('puts a cleared video back from its downloaded file, without converting it', async () => {
    const { mediaId, job } = await upload(b, await video('cleared', 4, 605));
    expect(await runMediaProcess(deps, job)).toBe('ready');
    const { storage_key: key } = await row(job.id);
    const master = await fileOf(key);
    await clear(job.id, key);
    const response = await fx.call(b, 'GET', `media/${mediaId}`);
    const read = mediaGetRoute.response.parse(await response.json());
    expect(read).toMatchObject({ original: 'cleared', playUrl: null });
    expect(read.previewUrl).not.toBeNull();

    const back = await upload(b, master);
    expect(await runMediaProcess({ ...deps, tools: NO_TOOLS }, back.job)).toBe('duplicate');
    expect(await row(back.job.id)).toMatchObject({
      rejected_reason: 'video_duplicate',
      duplicate_of_id: job.id,
    });
    expect(await row(job.id)).toMatchObject({ state: 'ready', original_purged_at: null });
    expect(await fileOf(key)).toEqual(master);
    expect((await mediaTrail(fx.db, b, job.id)).map((entry) => entry.action)).toEqual([
      'media.restored',
    ]);
    await expectGone(back.key);
  });

  it('puts a damaged video back from its downloaded file, which stays the only one', async () => {
    const { mediaId, job } = await upload(b, await video('damaged', 4, 609));
    expect(await runMediaProcess(deps, job)).toBe('ready');
    const { storage_key: key } = await row(job.id);
    const master = await fileOf(key);
    await fx.store.delete(key);
    await fx.store.putUnchecked(key, Buffer.from('other bytes'));
    await asOwner((trx) =>
      sql`update media_assets set damaged_at = now() where id = ${job.id}`.execute(trx),
    );
    const response = await fx.call(b, 'GET', `media/${mediaId}`);
    const read = mediaGetRoute.response.parse(await response.json());
    expect(read).toMatchObject({ original: 'damaged', playUrl: null });
    expect(read.previewUrl).not.toBeNull();

    const back = await upload(b, master);
    expect(await runMediaProcess({ ...deps, tools: NO_TOOLS }, back.job)).toBe('duplicate');
    expect(await row(back.job.id)).toMatchObject({ duplicate_of_id: job.id });
    expect(await row(job.id)).toMatchObject({ state: 'ready', damaged_at: null });
    expect(await fileOf(key)).toEqual(master);
  });

  it('puts a cleared or deleted video back when its source is converted again', async () => {
    const source = await video('source', 4, 604);
    const { job } = await upload(b, source);
    expect(await runMediaProcess(deps, job)).toBe('ready');
    const { storage_key: key } = await row(job.id);
    await clear(job.id, key);
    await asOwner((trx) =>
      sql`update media_assets set deleted_at = now() where id = ${job.id}`.execute(trx),
    );
    expect(await runMediaProcess(deps, (await upload(b, source)).job)).toBe('duplicate');
    expect(await row(job.id)).toMatchObject({ original_purged_at: null, deleted_at: null });
    expect(await fx.store.has(key)).toBe(true);
  });

  it('keeps a cleared video cleared when another file is uploaded', async () => {
    const { job } = await upload(b, await video('cleared-too', 4, 606));
    expect(await runMediaProcess(deps, job)).toBe('ready');
    await clear(job.id, (await row(job.id)).storage_key);
    const other = await upload(b, await video('another', 4, 607));
    expect(await runMediaProcess(deps, other.job)).toBe('ready');
    expect((await row(job.id)).original_purged_at).not.toBeNull();
  });

  it('converts the downloaded file when its video goes while it is put back', async () => {
    const { job } = await upload(b, await video('going', 4, 608));
    expect(await runMediaProcess(deps, job)).toBe('ready');
    const { storage_key: key } = await row(job.id);
    const again = await upload(b, await fileOf(key));
    let puts = 0;
    const put: MediaStore['put'] = async (...args) => {
      puts += 1;
      if (puts === 1) {
        await asOwner((trx) => sql`delete from media_assets where id = ${job.id}`.execute(trx));
      }
      return await fx.store.put(...args);
    };
    const store = { ...fx.store, put };
    expect(await runMediaProcess({ ...deps, store }, again.job)).toBe('ready');
    expect((await row(again.job.id)).storage_key).not.toBe(key);
    expect(await fx.store.has(key)).toBe(false);
  });

  it('names the key that restores a video, and whoever marked it while it converted', async () => {
    const data = await video('by-key', 4, 620);
    const key = await fx.grant(b, ['media:write', 'media:read']);
    const first = await upload(b, data);
    expect(await runMediaProcess(deps, first.job)).toBe('ready');
    const byKey = { actor_kind: 'grant', actor_id: key.id, sponsor_user_id: b.userId };
    const remove = () => fx.call(b, 'DELETE', `media/${first.mediaId}`);

    expect((await remove()).status).toBe(204);
    const second = await upload(b, data, false, { auth: key.auth });
    expect(await runMediaProcess(deps, second.job)).toBe('duplicate');
    expect((await mediaTrail(fx.db, b, first.job.id)).slice(1)).toEqual([
      { action: 'media.restored', ...byKey, surface: 'worker', has_request: false },
    ]);

    const third = await upload(b, data);
    await send(b, 'POST', `media/${third.mediaId}/ai-generated`, { auth: key.auth });
    expect(await runMediaProcess(deps, third.job)).toBe('duplicate');
    expect((await mediaTrail(fx.db, b, first.job.id)).slice(2)).toEqual([
      { action: 'media.ai_marked', ...byKey, surface: 'worker', has_request: false },
    ]);
  });

  it('retries a tool failure until the last attempt, then rejects', async () => {
    const data = await video('transient', 4, 650);
    const { job, key } = await upload(a, data);
    const slow = { ...deps, tools: { timeoutMs: 1 } };
    await expect(runMediaProcess(slow, job, false)).rejects.toMatchObject({ kind: 'timeout' });
    expect((await row(job.id)).state).toBe('processing');
    expect(await staging.parts(key)).toEqual(new Map([[1, data.byteLength]]));
    expect(await runMediaProcess(slow, job, true)).toBe('rejected');
    expect(await row(job.id)).toMatchObject({
      state: 'rejected',
      rejected_reason: 'video_unreadable',
    });
    await expectGone(key);
  });

  it('drops the staging files of a video deleted while it was queued', async () => {
    const { job, key } = await upload(a, await video('deleted', 4, 750));
    await asOwner(async (trx) =>
      sql`update media_assets set deleted_at = now() where id = ${job.id}`.execute(trx),
    );
    expect(await runMediaProcess(deps, job)).toBe('skipped');
    await expectGone(key);
  });

  it('throws on missing tools and leaves the row processing with its parts', async () => {
    const data = await video('missing', 4, 700);
    const { job, key } = await upload(a, data);
    const missing = { ...deps, tools: NO_TOOLS };
    await expect(runMediaProcess(missing, job)).rejects.toMatchObject({ kind: 'missing' });
    expect((await row(job.id)).state).toBe('processing');
    expect(await staging.parts(key)).toEqual(new Map([[1, data.byteLength]]));
    await staging.remove(key);
  });

  it('skips a row that is not processing', async () => {
    const { media } = await createUpload(a, 10);
    const job = { workspaceId: a.workspaceId, id: uuidOf(media) };
    expect(await runMediaProcess(deps, job)).toBe('skipped');
    expect((await row(job.id)).state).toBe('uploading');
  });

  it('processes the job that complete enqueued', async () => {
    const data = await video('routes', 4, 800);
    const { job, key } = await upload(b, data);
    const payloads = await asOwner<{ payload: MediaJob }[]>(async (trx) => {
      const { rows } = await sql`
        select j.payload from graphile_worker._private_jobs j
          join graphile_worker._private_tasks t on t.id = j.task_id
         where t.identifier = 'media_process' and j.payload->>'id' = ${job.id}
      `.execute(trx);
      return rows;
    });
    expect(payloads).toHaveLength(1);
    const payload = payloads[0]?.payload as MediaJob;
    expect(payload).toEqual(job);
    expect(await runMediaProcess(deps, payload)).toBe('ready');
    expect((await row(job.id)).state).toBe('ready');
    await expectGone(key);
  });
});
