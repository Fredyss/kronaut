import type { Actor } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { HttpClient } from '@kronaut/egress';
import type { JobHelpers } from 'graphile-worker';
import { sql } from 'kysely';
import { pino } from 'pino';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { idleCronDeps } from '../../actors/media/testing/db.ts';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import { createProviderRegistry, type ProviderRegistry } from '../../base/providers/providers.ts';
import { cronTaskList } from '../../cron.ts';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { type PublishFixture, startPublishFixture } from '../../steps/publish/testing.ts';
import { startTestBroker, type TestBroker } from '../../testing/broker.ts';
import { whileHeld } from '../../testing/lock-wait.ts';
import { addReadyExport, type ReadyExport } from '../../testing/ready-export.ts';
import { purgeDisconnectedCredentials } from './retention.ts';
import { DISCONNECTED_CREDENTIAL_DAYS } from './retention-rules.ts';

const SYSTEM: Actor = { kind: 'system' };
const RETAINED = 'retained';

let test: TestDatabase;
let fixture: PublishFixture;
let retainedApp: string;
let broker: TestBroker;
let providers: ProviderRegistry;

beforeAll(async () => {
  test = await startTestDatabase();
  fixture = await startPublishFixture(test, 'ws-credential-retention');
  retainedApp = await fixture.createApp('retained-client', RETAINED);
  const { fake, keyring } = fixture;
  const retained = {
    ...fake.manifest,
    id: RETAINED,
    dataRetention: { disconnectedDays: 7, lapsedDays: 30 },
  };
  providers = createProviderRegistry(
    [fake.manifest, retained],
    [fake.runtime, { ...fake.runtime, id: RETAINED }],
    () => ({}) as HttpClient,
  );
  broker = startTestBroker(test.brokerUrl, { keyring, providers });
});

afterAll(async () => {
  await broker?.stop();
  await fixture?.stop();
  await test?.stop();
});

async function account(
  status: string,
  ageDays: number,
  provider?: string,
  reason?: string,
): Promise<string> {
  const id = await (provider === undefined
    ? fixture.connectAccount(fixture.appId)
    : fixture.connectAccount(retainedApp, { provider }));
  await fixture.owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('social_accounts')
      .set({
        status,
        status_reason: reason ?? null,
        status_changed_at: sql<Date>`now() - make_interval(secs => ${ageDays * 86_400})`,
      })
      .where('id', '=', id)
      .execute(),
  );
  return id;
}

async function withCredentials(): Promise<string[]> {
  const rows = await fixture.owner.withActor(SYSTEM, (trx) =>
    trx.selectFrom('account_credentials').select('social_account_id').execute(),
  );
  return rows.map((row) => row.social_account_id).sort();
}

async function runRetention(): Promise<unknown> {
  const tasks = cronTaskList(fixture.db, pino({ level: 'silent' }), {
    ...fixture.deps,
    ...idleCronDeps(),
    broker: broker.client,
    providers,
  });
  await tasks[CRON_TASKS.credentialRetention]?.({}, {} as JobHelpers);
  const run = await fixture.owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('cron_runs')
      .select(['outcome', 'detail'])
      .where('task', '=', CRON_TASKS.credentialRetention)
      .orderBy('started_at', 'desc')
      .orderBy('id', 'desc')
      .executeTakeFirstOrThrow(),
  );
  expect(run.outcome).toBe('ok');
  return JSON.parse(run.detail ?? '');
}

function deletionsOf(accountIds: readonly string[]) {
  return fixture.owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['resource_kind', 'resource_id', 'social_account_ids', 'actor_kind', 'surface'])
      .select('args_summary')
      .where('action', '=', 'channel.credentials_deleted')
      .where('resource_id', 'in', accountIds)
      .orderBy('resource_id')
      .execute(),
  );
}

function deletedFor(accountId: string) {
  return {
    resource_kind: 'social_account',
    resource_id: accountId,
    social_account_ids: [accountId],
    actor_kind: 'system',
    surface: 'worker',
    args_summary: { reason: 'retention' },
  };
}

async function withData(accountId: string, provider: string): Promise<string> {
  const { destinationId } = await fixture.seed({ accountId, provider });
  await fixture.owner.withActor(SYSTEM, async (trx) => {
    const workspace_id = fixture.workspaceId;
    const observed_at = sql<Date>`now()`;
    const origin = { observed_at, provider, api_version: 'v3' };
    await trx
      .updateTable('post_destinations')
      .set({ remote_id: 'kept-video', remote_url: 'https://x.test/kept-video' })
      .where('id', '=', destinationId)
      .execute();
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
  return destinationId;
}

async function stateOf(accountId: string, destinationId: string) {
  return await fixture.owner.withActor(SYSTEM, async (trx) => {
    const count = (table: 'post_metric_snapshots' | 'destination_metric_pulls') =>
      trx
        .selectFrom(table)
        .select((eb) => eb.fn.countAll<string>().as('n'))
        .where('destination_id', '=', destinationId)
        .executeTakeFirstOrThrow();
    const profile = await trx
      .selectFrom('social_accounts')
      .select(['display_name', 'handle', 'profile_url', 'provider_subject_id'])
      .where('id', '=', accountId)
      .executeTakeFirstOrThrow();
    const daily = await trx
      .selectFrom('account_daily_metrics')
      .select((eb) => eb.fn.countAll<string>().as('n'))
      .where('social_account_id', '=', accountId)
      .executeTakeFirstOrThrow();
    const destination = await trx
      .selectFrom('post_destinations')
      .select(['remote_id', 'remote_url', 'account_label'])
      .where('id', '=', destinationId)
      .executeTakeFirst();
    const audits = await trx
      .selectFrom('audit_events')
      .select((eb) => eb.fn.countAll<string>().as('n'))
      .where('resource_id', '=', accountId)
      .where('action', '=', 'channel.data_purged')
      .executeTakeFirstOrThrow();
    return {
      displayName: profile.display_name,
      wiped: profile.handle === null && profile.profile_url === null,
      data: [
        Number((await count('post_metric_snapshots')).n),
        Number((await count('destination_metric_pulls')).n),
        Number(daily.n),
      ],
      remoteId: destination?.remote_id ?? null,
      linked: destination?.remote_url !== null,
      label: destination?.account_label,
      audits: Number(audits.n),
    };
  });
}

describe('credential retention', () => {
  it('purges credentials only of channels disconnected past the retention window', async () => {
    const drop = DISCONNECTED_CREDENTIAL_DAYS + 1;
    const active = await account('active', drop);
    const recent = await account('disconnected', DISCONNECTED_CREDENTIAL_DAYS - 1);
    const expired = await account('disconnected', drop);

    expect(await runRetention()).toMatchObject({ credentials: 1, purgedAccounts: 0 });

    const kept = await withCredentials();
    expect(kept).toContain(active);
    expect(kept).toContain(recent);
    expect(kept).not.toContain(expired);
    expect(await deletionsOf([active, recent, expired])).toEqual([deletedFor(expired)]);
    expect(await runRetention()).toMatchObject({ credentials: 0 });
    expect(await deletionsOf([expired])).toHaveLength(1);
  });

  it('works through more channels than one batch holds, with one row for each', async () => {
    const drop = DISCONNECTED_CREDENTIAL_DAYS + 1;
    const expired = [
      await account('disconnected', drop),
      await account('disconnected', drop),
      await account('disconnected', drop),
    ].sort();
    const run = { ...fixture.deps, broker: broker.client, providers };
    const counts = JSON.parse(await purgeDisconnectedCredentials(run, 2));
    expect(counts).toMatchObject({ credentials: 3 });
    expect(await deletionsOf(expired)).toEqual(expired.map(deletedFor));
  });
});

describe('credential retention beside another change of the channel', () => {
  it('writes no row when something else deleted the credentials first', async () => {
    const id = await account('disconnected', DISCONNECTED_CREDENTIAL_DAYS + 1);
    const counts = await whileHeld(
      fixture.owner,
      async (trx) => {
        await trx
          .selectFrom('social_accounts')
          .select('id')
          .where('id', '=', id)
          .forUpdate()
          .executeTakeFirstOrThrow();
        await trx.deleteFrom('account_credentials').where('social_account_id', '=', id).execute();
      },
      runRetention,
    );
    expect(counts).toMatchObject({ credentials: 0 });
    expect(await withCredentials()).not.toContain(id);
    expect(await deletionsOf([id])).toEqual([]);
  });

  it('keeps the credentials of a channel that is connected again while it runs', async () => {
    const id = await account('disconnected', DISCONNECTED_CREDENTIAL_DAYS + 1);
    const counts = await whileHeld(
      fixture.owner,
      (trx) =>
        trx.updateTable('social_accounts').set({ status: 'active' }).where('id', '=', id).execute(),
      runRetention,
    );
    expect(counts).toMatchObject({ credentials: 0 });
    expect(await withCredentials()).toContain(id);
    expect(await deletionsOf([id])).toEqual([]);
  });
});

describe('a channel the app names too early', () => {
  it.each([
    ['credentials', 'disconnected', DISCONNECTED_CREDENTIAL_DAYS - 1],
    ['credentials', 'active', DISCONNECTED_CREDENTIAL_DAYS + 1],
    ['all', 'active', DISCONNECTED_CREDENTIAL_DAYS + 1],
  ] as const)('keeps its data when %s is asked for while it is %s', async (what, status, age) => {
    const accountId = await account(status, age);
    const { workspaceId } = fixture;
    const input = { workspaceId, accountId, what, correlationId: crypto.randomUUID() };
    const nothing = { due: false, credentials: 0 };
    expect(await askBroker(broker.client, 'channel.drop_data', input)).toEqual(nothing);
    expect(await withCredentials()).toContain(accountId);
  });
});

describe('provider data retention', () => {
  it("purges a lapsed channel's data and keeps its publish record, once", async () => {
    const cases = {
      disconnected: await account('disconnected', 8, RETAINED),
      marginDisconnect: await account('disconnected', 5.5, RETAINED),
      recentDisconnect: await account('disconnected', 4, RETAINED),
      lapsed: await account('needs_reauth', 31, RETAINED),
      marginLapse: await account('needs_reauth', 28.5, RETAINED),
      recentLapse: await account('needs_reauth', 27, RETAINED),
      grantRevoked: await account('needs_reauth', 5.5, RETAINED, 'grant_revoked'),
      authRevoked: await account('needs_reauth', 5.5, RETAINED, 'auth_revoked'),
      otherProvider: await account('disconnected', 8),
    };
    const destinations = new Map<string, string>();
    for (const [name, id] of Object.entries(cases)) {
      destinations.set(id, await withData(id, name === 'otherProvider' ? 'fake' : RETAINED));
    }
    await fixture.owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('social_accounts')
        .set({ handle: '@retained', profile_url: 'https://x.test/c', provider_subject_id: 's' })
        .where('id', 'in', Object.values(cases))
        .execute(),
    );

    expect(await runRetention()).toMatchObject({ credentials: 0, purgedAccounts: 5 });
    expect(await runRetention()).toMatchObject({ purgedAccounts: 0 });

    const state = (id: string) => stateOf(id, destinations.get(id) ?? '');
    const post = { remoteId: 'kept-video', linked: true };
    const purged = { displayName: '', label: '', wiped: true, data: [0, 0, 0], ...post };
    const name = 'Fake account';
    const kept = { displayName: name, label: name, wiped: false, data: [1, 1, 1], audits: 0 };
    expect(await state(cases.disconnected)).toEqual({ ...purged, audits: 1 });
    expect(await state(cases.lapsed)).toEqual({ ...purged, audits: 1 });
    expect(await state(cases.marginDisconnect)).toEqual({ ...purged, audits: 1 });
    expect(await state(cases.marginLapse)).toEqual({ ...purged, audits: 1 });
    expect(await state(cases.grantRevoked)).toEqual({ ...purged, audits: 1 });
    expect(await state(cases.authRevoked)).toMatchObject(kept);
    expect(await state(cases.recentDisconnect)).toMatchObject(kept);
    expect(await state(cases.recentLapse)).toMatchObject(kept);
    expect(await state(cases.otherProvider)).toMatchObject(kept);
    const credentials = await withCredentials();
    expect(credentials).not.toContain(cases.disconnected);
    expect(credentials).not.toContain(cases.lapsed);
    expect(credentials).not.toContain(cases.marginDisconnect);
    expect(credentials).not.toContain(cases.marginLapse);
    expect(credentials).toEqual(
      expect.arrayContaining([cases.recentDisconnect, cases.recentLapse, cases.otherProvider]),
    );
  });

  it('finds a channel that was cleaned before the name on its posts was', async () => {
    const id = await account('disconnected', 8, RETAINED);
    const destination = await withData(id, RETAINED);
    expect(await runRetention()).toMatchObject({ purgedAccounts: 1 });
    await fixture.owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('post_destinations')
        .set({ account_label: 'Left over' })
        .where('id', '=', destination)
        .execute(),
    );
    expect(await runRetention()).toMatchObject({ purgedAccounts: 1 });
    expect(await stateOf(id, destination)).toMatchObject({ label: '' });
    expect(await runRetention()).toMatchObject({ purgedAccounts: 0 });
  });

  it('keeps the numbers of a channel that is connected again before the broker is asked', async () => {
    const id = await account('needs_reauth', 31, RETAINED);
    const destination = await withData(id, RETAINED);
    const reconnecting: BrokerClient = {
      call: async (name, input) => {
        await fixture.owner.withActor(SYSTEM, (trx) =>
          trx
            .updateTable('social_accounts')
            .set({ status: 'active' })
            .where('id', '=', id)
            .execute(),
        );
        return await broker.client.call(name, input);
      },
    };
    const run = { ...fixture.deps, broker: reconnecting, providers };
    expect(JSON.parse(await purgeDisconnectedCredentials(run))).toMatchObject({
      purgedAccounts: 0,
    });
    expect(await stateOf(id, destination)).toMatchObject({ data: [1, 1, 1], audits: 0 });
    expect(await withCredentials()).toContain(id);
  });

  it('ends an export that was made before the numbers were gone', async () => {
    const id = await account('needs_reauth', 31, RETAINED);
    const destination = await withData(id, RETAINED);
    const made: ReadyExport[] = [];
    const between: BrokerClient = {
      call: async (name, input) => {
        const answer = await broker.client.call(name, input);
        made.push(await addReadyExport(fixture.owner, fixture.workspaceId));
        return answer;
      },
    };
    const run = { ...fixture.deps, broker: between, providers };
    expect(JSON.parse(await purgeDisconnectedCredentials(run))).toMatchObject({
      purgedAccounts: 1,
    });
    expect(await stateOf(id, destination)).toMatchObject({ data: [0, 0, 0] });
    expect(await Promise.all(made.map((one) => one.ended()))).toEqual([true]);
  });

  it('deletes nothing while the broker is down, and everything on the next run', async () => {
    const id = await account('needs_reauth', 31, RETAINED);
    const destination = await withData(id, RETAINED);
    const down: BrokerClient = { call: async () => ({ kind: 'not_started' }) };
    const run = { ...fixture.deps, broker: down, providers };
    await purgeDisconnectedCredentials(run).catch(() => undefined);
    expect(await stateOf(id, destination)).toMatchObject({ data: [1, 1, 1], audits: 0 });
    expect(await runRetention()).toMatchObject({ purgedAccounts: 1 });
    expect(await stateOf(id, destination)).toMatchObject({ data: [0, 0, 0], audits: 1 });
  });
});
