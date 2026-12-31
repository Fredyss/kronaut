import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { decodePublicId, encodePublicId, type Role } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { storageKey } from '@kronaut/media';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type * as z from 'zod';
import { expectError } from '../../../base/http/testing.ts';
import {
  type Auth,
  CLI,
  call,
  callWithKey,
  create,
  createUser,
  doc,
  fake,
  insertAccount,
  insertGrant,
  internal,
  login,
  owner,
  ownerAuth,
  publishNow,
  scheduled,
  startPosts,
  stopPosts,
  store,
  VIDEO_PROVIDER,
  viewerAuth,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import { POSTER_TRANSFORM } from '../../../records/original-availability/thumbnail.ts';
import { setPolicy } from '../../../steps/approvals/testing.ts';
import { ClearingSchema, ClearingSettingsSchema, DAYS_MAX, HELD_MAX } from './overview.ts';

const PATH = 'media-clearing';
const CONFIRM = `${PATH}/confirm`;

let test: TestDatabase;
let account: string;

const asOwner = <T>(work: (trx: TenantDb) => Promise<T>) => owner.withActor(CLI, work);

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  await asOwner((trx) =>
    sql`insert into instance_state (instance_id) values (${randomUUID()})`.execute(trx),
  );
  await setPolicy({ mode: 'none', allow_self_approval: true, reschedule_tolerance_min: 0 });
  fake.fallback({ kind: 'publish', url: 'https://fake.example.test/live' });
  account = await insertAccount('Video', workspaceId, VIDEO_PROVIDER);
  await asOwner((trx) =>
    sql`with app as (insert into provider_apps (provider, client_id)
                     values (${VIDEO_PROVIDER}, 'fake-video-client') returning id)
        update social_accounts set provider_app_id = app.id
          from app where social_accounts.id = ${decodePublicId('socialAccount', account)}`.execute(
      trx,
    ),
  );
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await asOwner(async (trx) => {
    await sql`update media_assets set deleted_at = now() where kind = 'video'`.execute(trx);
    await sql`delete from workspace_media_settings`.execute(trx);
    await sql`delete from audit_events where action like 'media_clearing.%'`.execute(trx);
  });
});

const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest();

async function video(
  name: string,
  columns: Record<string, unknown> = {},
  thumbnail: Record<string, unknown> = {},
): Promise<string> {
  const file = randomBytes(100);
  const key = storageKey(workspaceId, sha256(file));
  await store.put(key, file, sha256(file));
  return await asOwner(async (trx) => {
    const { id } = await trx
      .insertInto('media_assets')
      .values({
        ...{ workspace_id: workspaceId, kind: 'video', state: 'ready', original_name: name },
        ...{ storage_key: key, sha256: sha256(file), mime: 'video/mp4', bytes: '100' },
        ...{ width: 640, height: 360, duration_ms: 4000 },
        ...columns,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    const poster = randomBytes(32);
    await trx
      .insertInto('media_renditions')
      .values({
        ...{ workspace_id: workspaceId, media_asset_id: id, purpose: 'thumb_768' },
        ...{ transform_hash: POSTER_TRANSFORM, storage_key: storageKey(workspaceId, poster) },
        ...{ sha256: poster, mime: 'image/webp', bytes: '3', ...thumbnail },
      })
      .execute();
    return encodePublicId('media', id);
  });
}

const draftWith = (mediaId: string) =>
  create(ownerAuth, {
    items: [{ doc: doc('Ahoj'), media: [{ mediaId }] }],
    destinations: [{ accountId: account, publishType: 'post' }],
  });

// Publishes a post with the video, so nothing needs its file any more.
async function sent(mediaId: string): Promise<string> {
  const post = await scheduled(await draftWith(mediaId));
  const { id } = await asOwner((trx) =>
    trx
      .selectFrom('post_destinations')
      .select('id')
      .where('post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow(),
  );
  await publishNow(id, { media: { signedUrl: async () => 'https://media.example.test/v.mp4' } });
  const { state } = await asOwner((trx) =>
    trx
      .selectFrom('post_destinations')
      .select('state')
      .where('id', '=', id)
      .executeTakeFirstOrThrow(),
  );
  expect(state).toBe('published');
  return post.id;
}

async function overviewOf(response: Response): Promise<z.output<typeof ClearingSchema>> {
  expect(response.status).toBe(200);
  return ClearingSchema.parse(await response.json());
}

// The answer to a change has no numbers: they take seconds in a large workspace, and the setting stays locked meanwhile.
async function settingsIn(response: Response): Promise<z.output<typeof ClearingSettingsSchema>> {
  expect(response.status).toBe(200);
  return ClearingSettingsSchema.strict().parse(await response.json());
}

const read = async (auth: Auth = ownerAuth) => overviewOf(await call('GET', PATH, auth));
const change = (clearAfterDays: unknown, auth: Auth = ownerAuth) =>
  call('PATCH', PATH, auth, { clearAfterDays });
const confirm = (auth: Auth = ownerAuth) => call('POST', CONFIRM, auth);

function settingsRow() {
  return asOwner((trx) =>
    trx
      .selectFrom('workspace_media_settings')
      .select(['clear_after_days', 'changed_at', 'paused_at'])
      .where('workspace_id', '=', workspaceId)
      .executeTakeFirst(),
  );
}

const trail = () =>
  asOwner((trx) =>
    trx
      .selectFrom('audit_events')
      .select(['action', 'resource_kind', 'resource_id', 'args_summary', 'actor_kind'])
      .where('action', 'like', 'media_clearing.%')
      .orderBy('occurred_at')
      .execute(),
  );

async function member(label: string, role: Role): Promise<Auth> {
  const userId = await createUser(label);
  await asOwner((trx) =>
    trx
      .insertInto('memberships')
      .values({ workspace_id: workspaceId, user_id: userId, role })
      .execute(),
  );
  return await login(label);
}

const reauthenticated = (minutesAgo: number) =>
  asOwner((trx) =>
    sql`update sessions set reauthenticated_at = now() - make_interval(mins => ${minutesAgo})`.execute(
      trx,
    ),
  );

const requests: readonly [string, (auth: Auth) => Promise<Response>][] = [
  ['media_clearing.get', (auth) => call('GET', PATH, auth)],
  ['media_clearing.update', (auth) => change(30, auth)],
  ['media_clearing.confirm', confirm],
];

async function needsPassword(response: Response): Promise<void> {
  const { details } = await expectError(response, 403, 'forbidden');
  expect(details).toEqual([{ path: 'authorization', code: 'reauth_required' }]);
}

describe('who may see and change whether published videos are deleted', () => {
  it.each(requests)('%s serves an admin and refuses everyone below', async (id, request) => {
    const admin = await member(`${id}-admin`, 'admin');
    expect((await request(admin)).status).toBe(200);
    const editor = await member(`${id}-editor`, 'editor');
    for (const auth of [editor, viewerAuth]) {
      await expectError(await request(auth), 403, 'forbidden');
    }
  });

  it.each(requests)('%s never serves a key', async (_, request) => {
    const key = await insertGrant({ scopes: ['media:read', 'media:write', 'posts:read'] });
    await expectError(await request(key), 401, 'unauthenticated');
    expect(await settingsRow()).toBeUndefined();
  });

  it('asks for the password again to turn it on, change the days or confirm, not to turn it off', async () => {
    expect((await change(30)).status).toBe(200);
    await reauthenticated(11);
    try {
      await needsPassword(await change(7));
      await needsPassword(await confirm());
      expect((await settingsRow())?.clear_after_days).toBe(30);
      expect((await settingsIn(await change(null))).clearAfterDays).toBeNull();
      await needsPassword(await change(30));
      expect((await read()).clearAfterDays).toBeNull();
    } finally {
      await reauthenticated(0);
    }
  });
});

describe('changing after how many days', () => {
  it.each([1, DAYS_MAX])('takes %i', async (days) => {
    expect((await settingsIn(await change(days))).clearAfterDays).toBe(days);
    expect((await settingsRow())?.clear_after_days).toBe(days);
  });

  it.each([0, DAYS_MAX + 1, 1.5, '30', undefined])('refuses %s', async (days) => {
    await expectError(await change(days), 400, 'invalid_request');
    expect(await settingsRow()).toBeUndefined();
  });

  it('records each change once, and the same number again changes nothing', async () => {
    await change(30);
    const first = await settingsRow();
    await change(30);
    expect(await settingsRow()).toEqual(first);
    await change(7);
    const second = await settingsRow();
    expect(second?.changed_at.getTime()).toBeGreaterThan(first?.changed_at.getTime() ?? 0);
    await change(null);
    await change(null);
    const about = { resource_kind: 'workspace', resource_id: workspaceId, actor_kind: 'user' };
    const updated = (days: number | null) => ({
      ...{ action: 'media_clearing.updated', args_summary: { clear_after_days: days } },
      ...about,
    });
    expect(await trail()).toEqual([updated(30), updated(7), updated(null)]);
  });

  it('refuses a change that was decided on other days than the ones now, and changes nothing', async () => {
    const decided = (expectedDays: number | null, clearAfterDays: number | null) =>
      call('PATCH', PATH, ownerAuth, { clearAfterDays, expectedDays });
    await expectError(await decided(30, 14), 409, 'version_conflict');
    expect(await settingsRow()).toBeUndefined();
    expect((await settingsIn(await decided(null, 60))).clearAfterDays).toBe(60);
    const before = await settingsRow();
    await expectError(await decided(null, 30), 409, 'version_conflict');
    await expectError(await decided(7, 14), 409, 'version_conflict');
    await expectError(await decided(7, null), 409, 'version_conflict');
    expect(await settingsRow()).toEqual(before);
    expect(await trail()).toHaveLength(1);
    expect((await settingsIn(await decided(7, 60))).clearAfterDays).toBe(60);
    expect(await settingsRow()).toEqual(before);
    expect((await settingsIn(await decided(60, 14))).clearAfterDays).toBe(14);
    expect((await settingsIn(await change(null))).clearAfterDays).toBeNull();
  });

  it.each([0, DAYS_MAX + 1, '30'])('refuses %s as the days somebody saw', async (expectedDays) => {
    const body = { clearAfterDays: 30, expectedDays };
    await expectError(await call('PATCH', PATH, ownerAuth, body), 400, 'invalid_request');
  });

  it('answers a repeated request once', async () => {
    const key = randomUUID();
    const send = () => callWithKey('PATCH', PATH, ownerAuth, { body: { clearAfterDays: 14 }, key });
    const first = await settingsIn(await send());
    const second = await send();
    expect(second.headers.get('idempotent-replayed')).toBe('true');
    expect(await second.json()).toEqual(first);
    expect(await trail()).toHaveLength(1);
  });

  it('starts every wait again when it is turned on, and goes on with them when the days change', async () => {
    const id = await video('waits', { free_since: sql`now() - interval '90 days'` });
    await sent(id);
    const since = async () =>
      (
        await asOwner((trx) =>
          sql<{
            since: Date | null;
          }>`select free_since as since from media_assets where original_name = 'waits' and deleted_at is null`.execute(
            trx,
          ),
        )
      ).rows[0]?.since;
    const wait = () =>
      asOwner((trx) =>
        sql`update media_assets set free_since = now() where original_name = 'waits'`.execute(trx),
      );
    await wait();
    await change(30);
    expect(await since()).toBeNull();
    await wait();
    const before = await since();
    await change(7);
    expect(await since()).toEqual(before);
    await change(null);
    expect((await read()).nextClearsOn).toBeNull();
    await change(7);
    expect(await since()).toBeNull();
  });
});

describe('what the setting does with the videos there are', () => {
  it('counts what is stored, what nothing needs any more and what is held back, also while it is off', async () => {
    await sent(await video('sent'));
    await sent(await video('sent too'));
    await draftWith(await video('in a draft'));
    await video('unused');
    await sent(await video('kept', { kept_at: sql`now()` }));
    await sent(await video('bare', {}, { damaged_at: sql`now()` }));
    const evergreen = await sent(await video('evergreen'));
    await asOwner((trx) =>
      sql`insert into evergreen_posts (workspace_id, post_id, owner_user_id)
          select workspace_id, ${internal(evergreen)}, owner_id
            from (select ${workspaceId}::uuid as workspace_id,
                         (select user_id from memberships where workspace_id = ${workspaceId}
                             and role = 'owner') as owner_id) o`.execute(trx),
    );
    // Both reasons fit a kept draft, and the first one counts.
    await draftWith(await video('kept draft', { kept_at: sql`now()` }));
    const damaged = await video('damaged');
    await draftWith(damaged);
    await asOwner((trx) =>
      sql`update media_assets set damaged_at = now() where original_name = 'damaged'`.execute(trx),
    );
    await video('cleared', { original_purged_at: sql`now()` });
    await video('converting', { state: 'processing' });

    const overview = await read();
    expect(overview).toMatchObject({
      ...{ clearAfterDays: null, needsConfirmation: false, nextClearsOn: null },
      stored: { count: 9, bytes: 900 },
      clearable: { count: 2, bytes: 200 },
    });
    const held = overview.held.map(({ reason, count, bytes, videos }) => ({
      ...{ reason, count, bytes, names: videos.map(({ name }) => name) },
    }));
    expect(held).toEqual([
      { reason: 'kept', count: 2, bytes: 200, names: ['kept draft', 'kept'] },
      { reason: 'damaged', count: 1, bytes: 100, names: ['damaged'] },
      { reason: 'in_use', count: 1, bytes: 100, names: ['in a draft'] },
      { reason: 'repeats', count: 1, bytes: 100, names: ['evergreen'] },
      { reason: 'no_published_post', count: 1, bytes: 100, names: ['unused'] },
      { reason: 'thumbnail_damaged', count: 1, bytes: 100, names: ['bare'] },
    ]);
    expect(overview.held[1]?.videos[0]?.mediaId).toBe(damaged);
  });

  it(`names the newest ${HELD_MAX} videos of each reason and counts them all`, async () => {
    for (let n = 1; n <= HELD_MAX + 1; n += 1) await video(`video ${n}`);
    const [unused] = (await read()).held;
    expect(unused).toMatchObject({ reason: 'no_published_post', count: HELD_MAX + 1 });
    expect(unused?.videos.map(({ name }) => name)).toEqual(
      Array.from({ length: HELD_MAX }, (_, index) => `video ${HELD_MAX + 1 - index}`),
    );
  });

  it('says when the next file is deleted, at the earliest a day after the last change', async () => {
    await change(30);
    const wait = (name: string, days: number) =>
      asOwner(async (trx) => {
        const at = sql`now() - make_interval(days => ${days})`;
        await sql`update media_assets set free_since = ${at} where original_name = ${name}`.execute(
          trx,
        );
        await sql`update post_destinations set published_at = least(published_at, ${at})`.execute(
          trx,
        );
      });
    await sent(await video('later'));
    await sent(await video('sooner'));
    expect((await read()).nextClearsOn).toBeNull();
    await wait('sooner', 10);
    await wait('later', 3);
    const inDays = async () =>
      Math.round((Date.parse((await read()).nextClearsOn ?? '') - Date.now()) / 3_600_000) / 24;
    expect(await inDays()).toBe(20);
    await wait('sooner', 300);
    expect(await inDays()).toBe(1);
  });
});

// Everyone is signed out by it, and the tests need their sessions.
async function restore(): Promise<void> {
  await asOwner(async (trx) => {
    await sql`create temporary table signed_in on commit drop as select * from sessions`.execute(
      trx,
    );
    await sql`select instance_mark_restored()`.execute(trx);
    await sql`insert into sessions select * from signed_in`.execute(trx);
    await sql`update instance_state set publishing_paused = false, paused_reason = null`.execute(
      trx,
    );
  });
}

describe('confirming after a restore', () => {
  const pause = () =>
    asOwner((trx) => sql`update workspace_media_settings set paused_at = now()`.execute(trx));

  it('is needed where it was on, and no deletion that had only begun is finished', async () => {
    await change(30);
    await video('begun', { original_purged_at: sql`now()` });
    await video('whole');
    await restore();
    expect(await read()).toMatchObject({ clearAfterDays: 30, needsConfirmation: true });
    const { rows } = await asOwner((trx) =>
      sql`select original_name, original_removed_at is null as open
            from media_assets where kind = 'video' and deleted_at is null order by 1`.execute(trx),
    );
    expect(rows).toEqual([
      { original_name: 'begun', open: false },
      { original_name: 'whole', open: true },
    ]);
  });

  it('is not needed where it was off', async () => {
    await change(30);
    await change(null);
    await restore();
    expect(await read()).toMatchObject({ clearAfterDays: null, needsConfirmation: false });
  });

  it('says whether publishing is paused on the server, because no wait begins until then', async () => {
    const pausePublishing = (paused: boolean) =>
      asOwner((trx) =>
        sql`update instance_state set publishing_paused = ${paused},
                   paused_reason = ${paused ? 'operator' : null}`.execute(trx),
      );
    expect(await read()).toMatchObject({ publishingPaused: false });
    await pausePublishing(true);
    const answers = [await read(), await settingsIn(await change(30))];
    await pausePublishing(false);
    expect(answers).toMatchObject([{ publishingPaused: true }, { publishingPaused: true }]);
  });

  it('lets it go on, with every wait from the beginning', async () => {
    await change(30);
    await sent(await video('waits'));
    await asOwner((trx) =>
      sql`update media_assets set free_since = now() where original_name = 'waits'`.execute(trx),
    );
    await pause();
    expect(await read()).toMatchObject({ needsConfirmation: true, nextClearsOn: null });
    const after = await settingsIn(await confirm());
    expect(after).toMatchObject({ clearAfterDays: 30, needsConfirmation: false });
    expect((await read()).nextClearsOn).toBeNull();
    const { rows } = await asOwner((trx) =>
      sql`select 1 from media_assets where free_since is not null and deleted_at is null`.execute(
        trx,
      ),
    );
    expect(rows).toEqual([]);
    expect((await trail()).map(({ action, args_summary }) => [action, args_summary])).toEqual([
      ['media_clearing.updated', { clear_after_days: 30 }],
      ['media_clearing.confirmed', {}],
    ]);
  });

  it('is over when it is turned off instead', async () => {
    await change(30);
    await pause();
    const off = await settingsIn(await change(null));
    expect(off).toMatchObject({ clearAfterDays: null, needsConfirmation: false });
    expect((await settingsRow())?.paused_at).toBeNull();
  });

  it('goes on waiting while only the days change', async () => {
    await change(30);
    await pause();
    expect(await settingsIn(await change(7))).toMatchObject({ needsConfirmation: true });
  });

  it('changes and records nothing when nothing waits for it', async () => {
    expect(await settingsIn(await confirm())).toMatchObject({ clearAfterDays: null });
    expect(await settingsRow()).toBeUndefined();
    await change(30);
    const before = await settingsRow();
    await confirm();
    expect(await settingsRow()).toEqual(before);
    expect((await trail()).map(({ action }) => action)).toEqual(['media_clearing.updated']);
  });
});
