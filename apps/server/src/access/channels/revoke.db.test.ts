import { randomUUID } from 'node:crypto';
import type { ProviderError, RevokeInput } from '@kronaut/core';
import { ProviderFailure } from '@kronaut/core';
import type { Actor } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { HttpClient } from '@kronaut/egress';
import type { JobHelpers } from 'graphile-worker';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createProviderRegistry } from '../../base/providers/providers.ts';
import type { RevokeJob } from '../../infrastructure/jobs/jobs.ts';
import { type PublishFixture, startPublishFixture } from '../../steps/publish/testing.ts';
import { startTestBroker, type TestBroker } from '../../testing/broker.ts';
import { auditsAbout } from '../audit/testing.ts';
import { type RevokeDeps, revokeTask, runRevoke } from './revoke-job.ts';

const SYSTEM: Actor = { kind: 'system' };

let test: TestDatabase;
let fixture: PublishFixture;
const revoked: RevokeInput<unknown>[] = [];
let failure: ProviderError | null = null;
const brokers: TestBroker[] = [];

beforeAll(async () => {
  test = await startTestDatabase();
  fixture = await startPublishFixture(test, 'ws-credential-revoke');
  fixture.fake.runtime.revoke = async (_ctx, input) => {
    if (failure !== null) throw new ProviderFailure(failure);
    revoked.push(input);
  };
});

afterEach(async () => {
  await Promise.all(brokers.splice(0).map((broker) => broker.stop()));
  revoked.length = 0;
  failure = null;
});

afterAll(async () => {
  await fixture?.stop();
  await test?.stop();
});

function deps(providers = fixture.deps.providers): RevokeDeps {
  const { keyring, db, deps } = fixture;
  const broker = startTestBroker(test.brokerUrl, { keyring, providers });
  brokers.push(broker);
  return { db, broker: broker.client, logger: deps.logger };
}

async function disconnected(status = 'disconnected', accountId?: string): Promise<RevokeJob> {
  const id = accountId ?? (await fixture.connectAccount(fixture.appId));
  await fixture.owner.withActor(SYSTEM, (trx) =>
    trx.updateTable('social_accounts').set({ status }).where('id', '=', id).execute(),
  );
  return { workspaceId: fixture.workspaceId, accountId: id };
}

async function credentialOf(accountId: string) {
  return await fixture.owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('account_credentials')
      .select(['id', 'version'])
      .where('social_account_id', '=', accountId)
      .executeTakeFirstOrThrow(),
  );
}

describe('credential revoke job', () => {
  it('revokes the stored token of a disconnected channel with its app', async () => {
    const job = await disconnected();
    expect(await runRevoke(deps(), job)).toBe('revoked');
    expect(revoked).toHaveLength(1);
    expect(revoked[0]?.app.clientId).toBeTruthy();
    expect(revoked[0]?.credentials).toBeTruthy();
  });

  it('skips a channel that was connected again or holds no credential', async () => {
    const reconnected = await disconnected('active');
    expect(await runRevoke(deps(), reconnected)).toBe('skipped');
    const emptied = await disconnected();
    await fixture.owner.withActor(SYSTEM, (trx) =>
      trx
        .deleteFrom('account_credentials')
        .where('social_account_id', '=', emptied.accountId)
        .execute(),
    );
    expect(await runRevoke(deps(), emptied)).toBe('skipped');
    expect(revoked).toEqual([]);
  });

  it('runs a job queued before the upgrade, which names the credential and its version', async () => {
    const { workspaceId, accountId } = await disconnected();
    const task = revokeTask(deps());
    await task({ workspaceId, ...(await credentialOf(accountId)) }, {} as JobHelpers);
    expect(revoked).toHaveLength(1);
    await task({ workspaceId, id: randomUUID(), version: 1 }, {} as JobHelpers);
    await task({ workspaceId }, {} as JobHelpers);
    expect(revoked).toHaveLength(1);
  });

  it('retries an outage and gives up on a refusal', async () => {
    const job = await disconnected();
    failure = { kind: 'transient', detail: 'http_503' };
    await expect(runRevoke(deps(), job)).rejects.toThrow('could not revoke the token now');
    failure = { kind: 'permanent', code: 'unauthorized_client' };
    expect(await runRevoke(deps(), job)).toBe('refused');
  });

  it('flags the active channels of the revoked Google account or token, after a revoke only', async () => {
    const { fake } = fixture;
    const provider = 'shared';
    const app = await fixture.createApp('shared-client', provider);
    const otherApp = await fixture.createApp('shared-client-2', provider);
    const providers = createProviderRegistry(
      [{ ...fake.manifest, id: provider, dataRetention: { disconnectedDays: 7, lapsedDays: 30 } }],
      [
        {
          ...fake.runtime,
          id: provider,
          sharesGrant: (a, b) => JSON.stringify(a) === JSON.stringify(b),
        },
      ],
      () => ({}) as HttpClient,
    );
    const connect = async (token: string, subject: string | null = null, appId = app) => {
      const id = await fixture.connectAccount(appId, { provider, value: { token } });
      await fixture.owner.withActor(SYSTEM, (trx) =>
        trx
          .updateTable('social_accounts')
          .set({ provider_subject_id: subject })
          .where('id', '=', id)
          .execute(),
      );
      return id;
    };
    const [revokedId, sibling, sameSubject, otherSubject, other, refusedId, spared, otherProject] =
      [
        await connect('grant-a', 'google-1'),
        await connect('grant-a'),
        await connect('grant-d', 'google-1'),
        await connect('grant-e', 'google-2'),
        await connect('grant-b'),
        await connect('grant-c'),
        await connect('grant-c'),
        await connect('grant-f', 'google-1', otherApp),
      ];
    expect(await runRevoke(deps(providers), await disconnected('disconnected', revokedId))).toBe(
      'revoked',
    );
    failure = { kind: 'permanent', code: 'unauthorized_client' };
    expect(await runRevoke(deps(providers), await disconnected('disconnected', refusedId))).toBe(
      'refused',
    );
    const rows = await fixture.owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('social_accounts')
        .select(['id', 'status', 'status_reason'])
        .where('id', 'in', [sibling, sameSubject, otherSubject, other, spared, otherProject])
        .execute(),
    );
    expect(rows).toEqual(
      expect.arrayContaining([
        { id: sibling, status: 'needs_reauth', status_reason: 'grant_revoked' },
        { id: sameSubject, status: 'needs_reauth', status_reason: 'grant_revoked' },
        { id: otherSubject, status: 'active', status_reason: null },
        { id: other, status: 'active', status_reason: null },
        { id: spared, status: 'active', status_reason: null },
        { id: otherProject, status: 'active', status_reason: null },
      ]),
    );
    expect(await fixture.owner.withActor(SYSTEM, (trx) => auditsAbout(trx, sibling))).toEqual([
      expect.objectContaining({ action: 'channel.needs_reauth', error_code: 'grant_revoked' }),
    ]);
  });
});
