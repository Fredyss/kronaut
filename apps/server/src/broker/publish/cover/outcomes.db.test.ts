import { randomBytes } from 'node:crypto';
import type { ProviderError } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createProviderRegistry } from '../../../base/providers/providers.ts';
import {
  createApp,
  fake,
  fixture,
  owner,
  SYSTEM,
  startHarness,
  stopHarness,
  workspaceId,
} from '../../../steps/publish/testing/harness.ts';
import type { Seeded } from '../../../steps/publish/testing.ts';
import {
  coverNetwork,
  coverOf,
  makeCoverDue,
  stopByPerson,
  videoWithCover,
} from '../../../steps/publish/video-cover/testing.ts';
import { createMediaRoom } from '../media.ts';

let test: TestDatabase;
let covers: ReturnType<typeof coverNetwork>;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-cover-outcomes');
  fake.configureAuth({ refresh: 'reusable', warnLeadMs: 0 });
  covers = coverNetwork();
});

afterAll(async () => {
  fake.configureAuth({ refresh: 'none', warnLeadMs: 0 });
  await stopHarness();
  await test?.stop();
});

afterEach(() => {
  const left = covers.network.script.splice(0);
  covers.network.calls.length = 0;
  covers.network.sent = 0;
  expect(left).toEqual([]);
});

const SET = { kind: 'set' } as const;
const PROCESSING = { kind: 'processing' } as const;
const EXPIRED: ProviderError = { kind: 'auth_expired' };
const FRESH = { credentials: { token: 'fresh' }, grantedScopes: [] };
const VIDEO = { kind: 'publish', remoteId: 'vid-1', url: 'https://v.example.test/vid-1' } as const;

// Each has an app and a channel of its own, so a flag on one stays with its test.
async function live() {
  const appId = await createApp(`app-${crypto.randomUUID()}`);
  const { seeded, picture } = await videoWithCover({ appId });
  fake.script(VIDEO);
  await covers.publish(seeded);
  expect(await coverOf(seeded)).toMatchObject({ state: 'waiting' });
  return { seeded, picture };
}

const keyOf = ({ destinationId }: Seeded) => ({ workspaceId, destinationId });
const ask = (seeded: Seeded, gone?: AbortSignal, by = covers) =>
  by.deps.broker.call('publish.cover', keyOf(seeded), gone);

// As a network whose sign-in is renewed in another way, or not at all.
function renewedAs(refresh: 'none' | 'single_use') {
  fake.configureAuth({ refresh, warnLeadMs: 0 });
  const network = coverNetwork();
  fake.configureAuth({ refresh: 'reusable', warnLeadMs: 0 });
  return network;
}

const unchecked = (query: ReturnType<typeof sql>) =>
  owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await query.execute(trx);
  });

const channelStatus = async ({ accountId }: Seeded) =>
  await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('social_accounts as a')
      .innerJoin('provider_apps as p', 'p.id', 'a.provider_app_id')
      .select(['a.status as channel', 'p.status as app'])
      .where('a.id', '=', accountId)
      .executeTakeFirstOrThrow(),
  );

describe('a sign-in that is over', () => {
  it('is renewed, and the picture goes out at once with the new one', async () => {
    const { seeded } = await live();
    fake.scriptRefresh({ kind: 'issue', issued: FRESH });
    covers.network.script.push({ asked: EXPIRED }, { answered: SET });
    await ask(seeded);
    expect(covers.network.calls.map(({ credentials }) => credentials)).toEqual([
      expect.not.objectContaining({ token: 'fresh' }),
      { token: 'fresh' },
    ]);
    expect(await coverOf(seeded)).toMatchObject({ state: 'set', tries: 1 });
  });

  it('is renewed after the picture went out too, and the next one waits its turn', async () => {
    const { seeded } = await live();
    fake.scriptRefresh({ kind: 'issue', issued: FRESH });
    covers.network.script.push({ answered: EXPIRED });
    await ask(seeded);
    expect(covers.network.sent).toBe(1);
    expect(await coverOf(seeded)).toMatchObject({
      state: 'waiting',
      waits_for: 'network',
      tries: 1,
      minutes: 5,
      doubt: false,
    });
  });

  it('is renewed once, and a second refusal asks people to connect the channel', async () => {
    const { seeded } = await live();
    const before = fake.refreshes.length;
    fake.scriptRefresh({ kind: 'issue', issued: FRESH });
    covers.network.script.push({ asked: EXPIRED }, { asked: EXPIRED });
    await ask(seeded);
    expect(fake.refreshes).toHaveLength(before + 1);
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', waits_for: 'channel' });
    expect(await channelStatus(seeded)).toMatchObject({ channel: 'needs_reauth' });
  });

  it.each<[string, ProviderError, string]>([
    ['is busy', { kind: 'transient' }, 'network'],
    ['refuses it', { kind: 'auth_revoked' }, 'channel'],
    ['refuses the app', { kind: 'app_config', code: 'invalid_client' }, 'app'],
  ])('sends nothing when the renewal %s', async (_, error, waits_for) => {
    const { seeded } = await live();
    fake.scriptRefresh({ kind: 'fail', error });
    covers.network.script.push({ asked: EXPIRED });
    await ask(seeded);
    expect(covers.network.calls).toHaveLength(1);
    expect(covers.network.sent).toBe(0);
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', waits_for, tries: 0 });
  });

  it.each([
    ['comes', { kind: 'issue', issued: FRESH }, [{ asked: EXPIRED }, { asked: PROCESSING }]],
    ['is busy', { kind: 'fail', error: { kind: 'transient' } }, [{ asked: EXPIRED }]],
  ] as const)('keeps an earlier doubt when the renewal %s', async (_, renewal, answers) => {
    const { seeded } = await live();
    covers.network.script.push({ answered: { kind: 'ambiguous' } });
    await ask(seeded);
    await makeCoverDue(seeded);
    fake.scriptRefresh(renewal);
    covers.network.script.push(...answers);
    await ask(seeded);
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', tries: 1, doubt: true });
  });

  it('asks people to connect the channel when a worker died with the only renewal', async () => {
    const { seeded } = await live();
    await unchecked(sql`update account_credentials
      set refresh_lease_until = now() - interval '1 second', refresh_lease_owner = 'dead-worker:lease'
      where social_account_id = ${seeded.accountId}`);
    const once = renewedAs('single_use');
    fake.scriptRefresh({ kind: 'fail', error: { kind: 'auth_revoked' } });
    once.network.script.push({ asked: EXPIRED });
    await ask(seeded, undefined, once);
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', waits_for: 'channel' });
  });

  it.each<[string, ProviderError, () => ReturnType<typeof coverNetwork>]>([
    ['on a network that has no renewal', EXPIRED, () => renewedAs('none')],
    ['when it was taken back', { kind: 'auth_revoked' }, () => covers],
  ])('is not renewed %s, and people are asked to connect the channel', async (_, asked, by) => {
    const { seeded } = await live();
    const before = fake.refreshes.length;
    const network = by();
    network.network.script.push({ asked });
    await ask(seeded, undefined, network);
    expect(fake.refreshes).toHaveLength(before);
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', waits_for: 'channel' });
    expect(await channelStatus(seeded)).toMatchObject({ channel: 'needs_reauth' });
  });

  it('sends nothing with the new one when a person stopped the cover meanwhile', async () => {
    const { seeded } = await live();
    fake.scriptRefresh({ kind: 'issue', issued: FRESH });
    covers.network.script.push({ asked: EXPIRED, before: () => stopByPerson(seeded) });
    await ask(seeded);
    expect(covers.network.calls).toHaveLength(1);
    expect(await coverOf(seeded)).toMatchObject({ state: 'stopped', reason: 'person' });
  });
});

describe('what a cover waits for', () => {
  it('is the app that the network refused, which is flagged', async () => {
    const { seeded } = await live();
    covers.network.script.push({ asked: { kind: 'app_config', code: 'disabled' } });
    await ask(seeded);
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', waits_for: 'app' });
    expect((await channelStatus(seeded)).app).not.toBe('active');
  });

  it('is the channel when its sign-in is gone', async () => {
    const { seeded } = await live();
    await unchecked(
      sql`delete from account_credentials where social_account_id = ${seeded.accountId}`,
    );
    await ask(seeded);
    expect(await coverOf(seeded)).toMatchObject({ waits_for: 'channel', try_id: null, minutes: 5 });
    expect(covers.network.calls).toEqual([]);
  });

  it('is the app on a server that no longer has the network', async () => {
    const { seeded } = await live();
    const providers = createProviderRegistry([], [], () => {
      throw new Error('no network');
    });
    const { broker } = fixture.publishWith({ providers });
    await broker.call('publish.cover', keyOf(seeded));
    expect(await coverOf(seeded)).toMatchObject({ waits_for: 'app', try_id: null, minutes: 5 });
  });
});

describe('a picture whose file is gone from the disk', () => {
  const lose = ({ assetId }: { readonly assetId: string }) =>
    unchecked(
      sql`update media_assets set storage_key = ${randomBytes(32).toString('hex')} where id = ${assetId}`,
    );

  it('ends the cover', async () => {
    const { seeded, picture } = await live();
    await lose(picture);
    covers.network.script.push({ answered: SET });
    await ask(seeded);
    expect(await coverOf(seeded)).toMatchObject({ state: 'not_set', reason: 'file_changed' });
  });

  it('leaves it unclear when an earlier answer was', async () => {
    const { seeded, picture } = await live();
    covers.network.script.push({ answered: { kind: 'ambiguous' } });
    await ask(seeded);
    await lose(picture);
    await makeCoverDue(seeded);
    covers.network.script.push({ answered: SET });
    await ask(seeded);
    expect(await coverOf(seeded)).toMatchObject({ state: 'unclear', reason: 'file_changed' });
  });
});

it('ends with a picture that was cleared from the library', async () => {
  const { seeded, picture } = await live();
  await unchecked(
    sql`update media_assets set original_purged_at = now() where id = ${picture.assetId}`,
  );
  covers.network.script.push({ answered: SET });
  await ask(seeded);
  expect(await coverOf(seeded)).toMatchObject({ state: 'not_set', reason: 'file_changed' });
});

it('leaves its place in memory to the next picture', async () => {
  const { seeded } = await live();
  const narrow = coverNetwork({ files: { room: createMediaRoom(1) } });
  narrow.network.script.push({ answered: { kind: 'transient' } }, { answered: SET });
  await ask(seeded, undefined, narrow);
  await makeCoverDue(seeded);
  await ask(seeded, AbortSignal.timeout(3000), narrow);
  expect(await coverOf(seeded)).toMatchObject({ state: 'set', tries: 2 });
});

it('keeps its own wait when a limit of the network is over sooner', async () => {
  const { seeded } = await live();
  const resetAt = Temporal.Now.instant().add({ minutes: 1 });
  covers.network.script.push({ answered: { kind: 'rate_limited', scope: 'account', resetAt } });
  await ask(seeded);
  expect(await coverOf(seeded)).toMatchObject({ waits_for: 'quota', minutes: 5 });
});

it('takes an answer that says it is there already as unclear', async () => {
  const { seeded } = await live();
  covers.network.script.push({ answered: { kind: 'duplicate' } });
  await ask(seeded);
  expect(await coverOf(seeded)).toMatchObject({ waits_for: 'unclear', doubt: true });
});

describe('an answer that the database refuses at first', () => {
  const ddl = (query: string) => owner.withActor(SYSTEM, (trx) => sql.raw(query).execute(trx));

  // A sequence isn't rolled back, so only the first write fails.
  beforeAll(() =>
    ddl(`create sequence cover_writes;
      grant usage on sequence cover_writes to public;
      create function refuse_first() returns trigger language plpgsql as
        $$ begin if nextval('cover_writes') = 1 then raise exception 'disk full'; end if; return new; end $$;
      create trigger refuse_first before update on destination_covers for each row
        when (old.try_id is not null and new.try_id is null) execute function refuse_first();`),
  );

  beforeEach(() => ddl('alter sequence cover_writes restart'));

  afterAll(() =>
    ddl(`drop trigger refuse_first on destination_covers; drop function refuse_first();
      drop sequence cover_writes;`),
  );

  it('is written again', async () => {
    const { seeded } = await live();
    covers.network.script.push({ answered: SET });
    await ask(seeded);
    expect(covers.network.sent).toBe(1);
    expect(await coverOf(seeded)).toMatchObject({ state: 'set', tries: 1 });
  });

  it('is written again after a renewal too', async () => {
    const { seeded } = await live();
    fake.scriptRefresh({ kind: 'fail', error: { kind: 'transient' } });
    covers.network.script.push({ asked: EXPIRED });
    await ask(seeded);
    expect(await coverOf(seeded)).toMatchObject({ waits_for: 'network', try_id: null });
  });
});

describe('a worker that goes away', () => {
  it.each([
    ['before the picture goes out ends the try', 'before', { state: 'waiting', tries: 0 }],
    ['after it leaves the broker to record the answer', 'during', { state: 'set', tries: 1 }],
  ] as const)('%s', async (_, when, row) => {
    const { seeded } = await live();
    const gone = new AbortController();
    const leave = () => gone.abort(new Error('gone'));
    covers.network.script.push({ answered: SET, [when]: leave });
    await ask(seeded, gone.signal);
    await vi.waitFor(async () =>
      expect(await coverOf(seeded)).toMatchObject({ ...row, doubt: false, try_id: null }),
    );
    expect(covers.network.sent).toBe(row.tries);
  });
});

it('is no matter of its own on a network that takes the cover with the post', async () => {
  const together = coverNetwork({ afterwards: false });
  const { seeded } = await videoWithCover();
  fake.script(VIDEO);
  await together.publish(seeded);
  expect(await coverOf(seeded)).toBeUndefined();
});
