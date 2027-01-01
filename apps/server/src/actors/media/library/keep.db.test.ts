import { randomUUID } from 'node:crypto';
import { setTimeout } from 'node:timers/promises';
import { createDatabase, type Database } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Auth, expectError } from '../../../base/http/testing.ts';
import { LibraryAssetSchema } from '../preview.ts';
import { asUser, type MediaDb, mediaTrail, startMediaDb, type Tenant } from '../testing/db.ts';
import { type InsertedVideo, insertVideo } from '../testing/stored-video.ts';
import { pngFixture } from '../testing.ts';
import { mediaListRoute } from './library-routes.ts';

let test: TestDatabase;
let fx: MediaDb;
let a: Tenant;
let owner: Database;

beforeAll(async () => {
  test = await startTestDatabase();
  fx = await startMediaDb(test, 'keep');
  owner = createDatabase({ connectionString: test.ownerUrl });
  ({ a } = fx);
  await fx.db.withTenant(a.workspaceId, asUser(a), (trx) =>
    trx
      .insertInto('workspace_media_settings')
      .values({
        ...{ workspace_id: a.workspaceId, clear_after_days: 30 },
        changed_at: sql`now() - interval '90 days'`,
      })
      .execute(),
  );
});

afterAll(async () => {
  await Promise.all([fx?.stop(), owner?.destroy()]);
  await test?.stop();
});

const waiting = () => insertVideo(fx.db, a, { free_since: sql`now() - interval '10 days'` });

const setKept = (video: { readonly id: string }, kept: boolean, auth: Auth = fx.auth(a)) =>
  fx.call(a, kept ? 'POST' : 'DELETE', `media/${video.id}/keep`, { auth });

async function assetOf(response: Response) {
  expect(response.status).toBe(200);
  return LibraryAssetSchema.parse(await response.json());
}

function rowOf({ uuid }: InsertedVideo) {
  return fx.db.withTenant(a.workspaceId, asUser(a), (trx) =>
    trx
      .selectFrom('media_assets')
      .select(['kept_at', 'free_since'])
      .where('id', '=', uuid)
      .executeTakeFirstOrThrow(),
  );
}

const actionsOf = async ({ uuid }: InsertedVideo) =>
  (await mediaTrail(fx.db, a, uuid)).map(({ action }) => action);

const daysFromNow = (date: string | null) =>
  date === null ? null : Math.round((Date.parse(date) - Date.now()) / 86_400_000);

describe('keeping the file of a video', () => {
  it('ends its wait, and a second time changes nothing', async () => {
    const video = await waiting();
    const kept = await assetOf(await setKept(video, true));
    expect(kept).toMatchObject({ kept: true, clearsOn: null, original: 'stored' });
    const row = await rowOf(video);
    expect(row).toEqual({ kept_at: expect.any(Date), free_since: null });

    expect((await assetOf(await setKept(video, true))).kept).toBe(true);
    expect(await rowOf(video)).toEqual(row);
    expect(await actionsOf(video)).toEqual(['media.kept']);
  });

  it('doesn’t wait for a post that is being written with it', async () => {
    const video = await waiting();
    const status = await fx.db.withTenant(a.workspaceId, asUser(a), async (post) => {
      const row = post.selectFrom('media_assets').select('id').where('id', '=', video.uuid);
      await row.forKeyShare().execute();
      const request = setKept(video, true).then((response) => response.status);
      return await Promise.race([request, setTimeout(5_000)]);
    });
    expect(status).toBe(200);
  });

  it('is taken back with the wait from the beginning, and a second time changes nothing', async () => {
    const video = await insertVideo(fx.db, a, {
      kept_at: sql`now()`,
      free_since: sql`now() - interval '10 days'`,
    });
    expect(await assetOf(await setKept(video, false))).toMatchObject({
      kept: false,
      clearsOn: null,
    });
    expect(await rowOf(video)).toEqual({ kept_at: null, free_since: null });
    expect((await assetOf(await setKept(video, false))).kept).toBe(false);
    expect(await actionsOf(video)).toEqual(['media.unkept']);
  });

  it('leaves a wait alone when a video that isn’t kept is given back', async () => {
    const video = await waiting();
    const before = await rowOf(video);
    expect((await assetOf(await setKept(video, false))).kept).toBe(false);
    expect(await rowOf(video)).toEqual(before);
    expect(await actionsOf(video)).toEqual([]);
  });

  it('is refused once the file was deleted', async () => {
    const video = await insertVideo(fx.db, a, { original_purged_at: sql`now()` });
    await expectError(await setKept(video, true), 409, 'media_cleared');
    await expectError(await setKept(video, false), 409, 'media_cleared');
    expect(await rowOf(video)).toEqual({ kept_at: null, free_since: null });
  });

  it('works for a damaged file, because it can come back', async () => {
    const video = await insertVideo(fx.db, a, { damaged_at: sql`now()` });
    const kept = await assetOf(await setKept(video, true));
    expect(kept).toMatchObject({ kept: true, original: 'damaged' });
  });

  it('is refused for an image, an upload that is being converted and a deleted video', async () => {
    const image = await fx.ingest(a, pngFixture({ width: 7, height: 5 }));
    await expectError(await setKept(image, true), 409, 'conflict');
    const processing = await insertVideo(fx.db, a, { state: 'processing' });
    await expectError(await setKept(processing, true), 409, 'conflict');
    const deleted = await insertVideo(fx.db, a, { deleted_at: sql`now()` });
    await expectError(await setKept(deleted, true), 404, 'not_found');
  });

  it('can be done by a contributor and by a key, but only a person takes it back', async () => {
    const video = await waiting();
    const contributor = await fx.member(a, 'keep-contributor', 'contributor');
    const { auth: key } = await fx.grant(a, ['media:read', 'media:write']);
    expect((await assetOf(await setKept(video, true, key))).kept).toBe(true);
    await expectError(await setKept(video, false, key), 401, 'unauthenticated');
    expect((await rowOf(video)).kept_at).not.toBeNull();
    expect((await assetOf(await setKept(video, false, contributor))).kept).toBe(false);
    expect((await assetOf(await setKept(video, true, contributor))).kept).toBe(true);
    const trail = await mediaTrail(fx.db, a, video.uuid);
    expect(trail.map(({ action, actor_kind }) => [action, actor_kind])).toEqual([
      ['media.kept', 'grant'],
      ['media.unkept', 'user'],
      ['media.kept', 'user'],
    ]);
  });
});

describe('the date on which the file of a video is deleted', () => {
  it('is in the library and in media.get, also for a viewer and a key', async () => {
    const [free, needed] = [await waiting(), await insertVideo(fx.db, a)];
    const viewer = await fx.member(a, 'keep-viewer', 'viewer');
    const { auth: key } = await fx.grant(a, ['media:read']);
    for (const auth of [fx.auth(a), viewer, key]) {
      const listed = mediaListRoute.response.parse(
        await (await fx.call(a, 'GET', 'media', { auth })).json(),
      );
      const dayOf = ({ id }: InsertedVideo) =>
        daysFromNow(listed.items.find((item) => item.id === id)?.clearsOn ?? null);
      expect([dayOf(free), dayOf(needed)]).toEqual([20, null]);
      const read = await fx.call(a, 'GET', `media/${free.id}`, { auth });
      const { kept, clearsOn, clearingPaused } = LibraryAssetSchema.parse(await read.json());
      expect([kept, daysFromNow(clearsOn), clearingPaused]).toEqual([false, 20, false]);
    }
  });

  it('says that no day counts while publishing is paused on the server', async () => {
    const video = await waiting();
    const pause = (on: boolean) =>
      owner.withActor({ kind: 'cli' }, (trx) =>
        sql`insert into instance_state (instance_id, publishing_paused, paused_reason)
            values (${randomUUID()}, true, 'operator')
            on conflict (singleton) do update set publishing_paused = ${on},
                                           paused_reason = ${on ? 'operator' : null}`.execute(trx),
      );
    await pause(true);
    const read = await fx.call(a, 'GET', `media/${video.id}`, { auth: fx.auth(a) });
    await pause(false);
    const { clearsOn, clearingPaused } = LibraryAssetSchema.parse(await read.json());
    expect([daysFromNow(clearsOn), clearingPaused]).toEqual([20, true]);
  });
});
