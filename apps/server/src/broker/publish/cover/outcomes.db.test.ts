import { randomBytes } from 'node:crypto';
import type { ProviderError } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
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
  makeDue,
  stopByPerson,
  videoWithCover,
} from '../../../steps/publish/video-cover/testing.ts';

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
const ask = (seeded: Seeded, gone?: AbortSignal) =>
  covers.deps.broker.call('publish.cover', keyOf(seeded), gone);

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
  ])('sends nothing when the renewal %s', async (_, error, waits_for) => {
    const { seeded } = await live();
    fake.scriptRefresh({ kind: 'fail', error });
    covers.network.script.push({ asked: EXPIRED });
    await ask(seeded);
    expect(covers.network.sent).toBe(0);
    expect(await coverOf(seeded)).toMatchObject({ state: 'waiting', waits_for, tries: 0 });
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
    await makeDue(seeded);
    covers.network.script.push({ answered: SET });
    await ask(seeded);
    expect(await coverOf(seeded)).toMatchObject({ state: 'unclear', reason: 'file_changed' });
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
