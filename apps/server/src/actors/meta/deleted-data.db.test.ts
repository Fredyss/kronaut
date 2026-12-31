import { randomBytes, randomUUID } from 'node:crypto';
import type { Actor, TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { HttpClient } from '@kronaut/egress';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { purgeDisconnectedCredentials } from '../../access/channels/retention.ts';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import { createProviderRegistry, type ProviderRegistry } from '../../base/providers/providers.ts';
import { runPublish } from '../../steps/publish/task.ts';
import {
  type PublishFixture,
  SEED_TEXT,
  startPublishFixture,
} from '../../steps/publish/testing.ts';
import { startTestBroker, type TestBroker } from '../../testing/broker.ts';
import { addReadyExport } from '../../testing/ready-export.ts';
import { runMetaLifecycle } from './lifecycle.ts';

const SYSTEM: Actor = { kind: 'system' };
const PROVIDER = 'threads';
const LINK = 'https://www.threads.example/@ada/post/1';
const logger = pino({ level: 'silent' });

let test: TestDatabase;
let fixture: PublishFixture;
let providers: ProviderRegistry;
let broker: TestBroker;
let deps: PublishFixture['deps'];
let appId: string;

beforeAll(async () => {
  test = await startTestDatabase();
  fixture = await startPublishFixture(test, 'ws-deleted-data');
  appId = await fixture.createApp('threads-client', PROVIDER);
  const { fake, keyring } = fixture;
  providers = createProviderRegistry(
    [{ ...fake.manifest, id: PROVIDER }],
    [{ ...fake.runtime, id: PROVIDER }],
    () => ({}) as HttpClient,
  );
  broker = startTestBroker(test.brokerUrl, { keyring, providers, logger });
  deps = fixture.publishWith({ providers });
});

afterAll(async () => {
  await broker?.stop();
  await fixture?.stop();
  await test?.stop();
});

function asOwner<T>(run: (trx: TenantDb) => Promise<T>): Promise<T> {
  return fixture.owner.withActor(SYSTEM, run);
}

async function channelOf(subjectId: string): Promise<string> {
  const id = await fixture.connectAccount(appId, { provider: PROVIDER });
  await asOwner((trx) =>
    trx
      .updateTable('social_accounts')
      .set({ handle: '@ada', provider_subject_id: subjectId })
      .where('id', '=', id)
      .execute(),
  );
  return id;
}

async function publish(destinationId: string): Promise<void> {
  await runPublish(deps, { workspaceId: fixture.workspaceId, id: destinationId });
}

async function publishedPost(accountId: string): Promise<string> {
  const { destinationId } = await fixture.seed({ accountId, provider: PROVIDER });
  fixture.fake.script({ kind: 'publish', remoteId: 'post-1', url: LINK });
  await publish(destinationId);
  return destinationId;
}

async function addNumbers(accountId: string, destinationId: string): Promise<void> {
  const workspace_id = fixture.workspaceId;
  const origin = { observed_at: sql<Date>`now()`, provider: PROVIDER, api_version: '1' };
  await asOwner(async (trx) => {
    await trx
      .insertInto('post_metric_snapshots')
      .values({ workspace_id, destination_id: destinationId, metric: 'views', value: 5, ...origin })
      .execute();
    await trx
      .insertInto('destination_metric_pulls')
      .values({ workspace_id, destination_id: destinationId, step: 1 })
      .execute();
    await trx
      .insertInto('account_daily_metrics')
      .values({
        workspace_id,
        social_account_id: accountId,
        day: '2026-11-01',
        metric: 'followers',
        value: 10,
        ...origin,
      })
      .execute();
  });
}

async function requestDeletion(subjectId: string): Promise<string> {
  const id = randomUUID();
  await asOwner((trx) =>
    trx
      .insertInto('meta_lifecycle_requests')
      .values({
        id,
        provider: PROVIDER,
        kind: 'deletion',
        subject_id: subjectId,
        request_hash: randomBytes(32),
        subject_hmac: randomBytes(32),
        confirmation_code: randomBytes(10)
          .toString('hex')
          .toUpperCase()
          .replace(/[^A-F]/g, 'A'),
      })
      .execute(),
  );
  return id;
}

function runDeletion(requestId: string, client: BrokerClient = broker.client) {
  return runMetaLifecycle({ db: fixture.db, broker: client, logger }, requestId);
}

async function dailyRun(): Promise<unknown> {
  const run = { ...fixture.deps, broker: broker.client, providers };
  return JSON.parse(await purgeDisconnectedCredentials(run));
}

async function linksOf(destinationId: string) {
  const { rows } = await asOwner((trx) =>
    sql<{ kind: string; remote_id: string | null; remote_url: string | null }>`
      select 'destination' as kind, remote_id, remote_url from post_destinations where id = ${destinationId}
      union all
      select 'part', remote_id, remote_url from destination_items where destination_id = ${destinationId}
      union all
      select 'attempt', remote_id, remote_url from publish_attempts where destination_id = ${destinationId}
      union all
      select 'send', remote_id, remote_url from destination_sends where destination_id = ${destinationId}
    `.execute(trx),
  );
  return Object.fromEntries(rows.map((row) => [row.kind, [row.remote_id, row.remote_url]]));
}

const WITH_LINK = ['post-1', LINK];
const WITHOUT_LINK = ['post-1', null];

function everywhere(expected: readonly (string | null)[]) {
  return { destination: expected, part: expected, attempt: expected, send: expected };
}

async function stored(accountId: string, destinationId: string) {
  return await asOwner(async (trx) => {
    const { rows } = await sql<Record<string, unknown>>`
      select d.state, d.account_label as label, a.display_name as name,
        (select count(*)::int from post_metric_snapshots where destination_id = d.id) as numbers,
        (select count(*)::int from destination_metric_pulls where destination_id = d.id) as pulls,
        (select count(*)::int from account_daily_metrics where social_account_id = a.id) as followers
      from post_destinations d join social_accounts a on a.id = d.social_account_id
      where d.id = ${destinationId} and a.id = ${accountId}
    `.execute(trx);
    return rows[0];
  });
}

async function auditsOf(accountId: string) {
  const rows = await asOwner((trx) =>
    trx
      .selectFrom('audit_events')
      .select(['action', 'args_summary'])
      .where('resource_id', '=', accountId)
      .orderBy('occurred_at')
      .orderBy('id')
      .execute(),
  );
  return rows.map((row) => [row.action, row.args_summary]);
}

const KEPT = { label: 'Fake account', name: 'Fake account', numbers: 1, pulls: 1, followers: 1 };
const GONE = { label: '', name: '', numbers: 0, pulls: 0, followers: 0 };
const PURGED = ['channel.data_purged', { reason: 'data_deletion_requested' }];

describe('what a deletion request through Meta removes', () => {
  it('takes the name, the numbers and the links, and keeps the post and other channels', async () => {
    const mine = await channelOf('person-1');
    const second = await channelOf('person-1');
    const other = await channelOf('person-2');
    const post = await publishedPost(mine);
    const otherPost = await publishedPost(other);
    const waiting = await fixture.seed({ accountId: second, provider: PROVIDER });
    await addNumbers(mine, post);
    await addNumbers(other, otherPost);
    const made = await addReadyExport(fixture.owner, fixture.workspaceId);
    expect(await linksOf(post)).toEqual(everywhere(WITH_LINK));

    expect(await runDeletion(await requestDeletion('person-1'))).toBe(2);

    expect(await stored(mine, post)).toEqual({ ...GONE, state: 'published' });
    expect(await linksOf(post)).toEqual(everywhere(WITHOUT_LINK));
    expect(await stored(other, otherPost)).toEqual({ ...KEPT, state: 'published' });
    expect(await linksOf(otherPost)).toEqual(everywhere(WITH_LINK));
    expect(await made.ended()).toBe(true);
    const text = await asOwner((trx) =>
      trx
        .selectFrom('post_revisions as r')
        .innerJoin('post_destinations as d', 'd.post_id', 'r.post_id')
        .select(sql<string>`r.snapshot::text`.as('text'))
        .where('d.id', '=', post)
        .executeTakeFirstOrThrow(),
    );
    expect(text.text).toContain(SEED_TEXT);
    expect(await auditsOf(mine)).toEqual([['channel.data_deleted', null]]);
    expect(await auditsOf(other)).toEqual([]);

    expect(await stored(second, waiting.destinationId)).toMatchObject({
      label: '',
      state: 'scheduled',
    });
    const sends = fixture.fake.calls.length;
    await publish(waiting.destinationId);
    expect(fixture.fake.calls).toHaveLength(sends);
    expect(await stored(second, waiting.destinationId)).toMatchObject({ state: 'blocked' });
    expect(await dailyRun()).toMatchObject({ purgedAccounts: 0 });
  });

  it('lets a post on its way finish, and the next daily run removes the link it brought', async () => {
    const channel = await channelOf('person-3');
    const { destinationId } = await fixture.seed({ accountId: channel, provider: PROVIDER });
    const request = await requestDeletion('person-3');
    fixture.fake.script({
      kind: 'publish',
      remoteId: 'post-1',
      url: LINK,
      afterPublic: async () => {
        expect(await runDeletion(request)).toBe(1);
      },
    });
    await publish(destinationId);
    expect(await stored(channel, destinationId)).toMatchObject({ label: '', state: 'published' });
    expect(await linksOf(destinationId)).toMatchObject({ destination: WITH_LINK });

    expect(await dailyRun()).toMatchObject({ purgedAccounts: 1 });

    expect(await linksOf(destinationId)).toEqual(everywhere(WITHOUT_LINK));
    expect(await stored(channel, destinationId)).toMatchObject({ state: 'published' });
    expect(await dailyRun()).toMatchObject({ purgedAccounts: 0 });
  });

  it('leaves nothing behind for a channel that is connected again before the job is done', async () => {
    const channel = await channelOf('person-4');
    const post = await publishedPost(channel);
    await addNumbers(channel, post);
    const request = await requestDeletion('person-4');
    const lost: BrokerClient = {
      call: async (name, input) => {
        await broker.client.call(name, input);
        return { kind: 'unknown' };
      },
    };
    await expect(runDeletion(request, lost)).rejects.toThrow('1 workspaces');
    await asOwner((trx) =>
      trx
        .updateTable('social_accounts')
        .set({ status: 'active', status_reason: null, display_name: 'New name' })
        .where('id', '=', channel)
        .execute(),
    );

    expect(await runDeletion(request)).toBe(1);

    expect(await stored(channel, post)).toEqual({ ...GONE, name: 'New name', state: 'published' });
    expect(await linksOf(post)).toEqual(everywhere(WITHOUT_LINK));
  });

  it('finds a channel whose request was handled before Kronaut removed the copies', async () => {
    const channel = await channelOf('person-5');
    const post = await publishedPost(channel);
    await asOwner((trx) =>
      trx
        .updateTable('social_accounts')
        .set({ status: 'disconnected', status_reason: 'data_deletion_requested' })
        .set({ display_name: '', handle: null, provider_subject_id: null })
        .where('id', '=', channel)
        .execute(),
    );
    expect(await dailyRun()).toMatchObject({ purgedAccounts: 1 });
    expect(await stored(channel, post)).toMatchObject({ label: '' });
    expect(await linksOf(post)).toEqual(everywhere(WITHOUT_LINK));
    expect(await auditsOf(channel)).toEqual([PURGED]);
  });

  it('keeps everything of a channel its owner disconnected', async () => {
    const channel = await channelOf('person-6');
    const post = await publishedPost(channel);
    await asOwner((trx) =>
      trx
        .updateTable('social_accounts')
        .set({ status: 'disconnected', status_reason: 'user' })
        .where('id', '=', channel)
        .execute(),
    );
    const { workspaceId } = fixture;
    const input = {
      workspaceId,
      accountId: channel,
      what: 'requested',
      correlationId: randomUUID(),
    } as const;
    const nothing = { due: false, credentials: 0 };
    expect(await askBroker(broker.client, 'channel.drop_data', input)).toEqual(nothing);
    expect(await dailyRun()).toMatchObject({ purgedAccounts: 0 });
    expect(await stored(channel, post)).toMatchObject({ label: 'Fake account' });
    expect(await linksOf(post)).toEqual(everywhere(WITH_LINK));
  });

  it('changes nothing of a finished attempt but its link, and that only by removing it', async () => {
    const post = await publishedPost(await channelOf('person-7'));
    const change = (set: { remote_url: string | null; error_code?: string }) =>
      asOwner((trx) =>
        trx.updateTable('publish_attempts').set(set).where('destination_id', '=', post).execute(),
      );
    const immutable = { code: 'KR005' };
    await expect(change({ remote_url: `${LINK}0` })).rejects.toMatchObject(immutable);
    await expect(change({ remote_url: null, error_code: 'x' })).rejects.toMatchObject(immutable);
    await change({ remote_url: null });
    expect(await linksOf(post)).toMatchObject({ attempt: WITHOUT_LINK });
  });
});
