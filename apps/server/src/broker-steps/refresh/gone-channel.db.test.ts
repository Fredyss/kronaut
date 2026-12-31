import type { Actor } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { askBroker } from '../../base/broker/ask.ts';
import { type PublishFixture, startPublishFixture } from '../../steps/publish/testing.ts';
import { startTestBroker, type TestBroker } from '../../testing/broker.ts';

const SYSTEM: Actor = { kind: 'system' };
const WEEK_MS = 7 * 86_400_000;

let test: TestDatabase;
let fixture: PublishFixture;
let broker: TestBroker;
let accountId: string;
let credentialId: string;

beforeAll(async () => {
  test = await startTestDatabase();
  fixture = await startPublishFixture(test, 'ws-gone-channel');
  const { keyring, providers } = fixture.refreshDeps;
  broker = startTestBroker(test.brokerUrl, { keyring, providers });
});

afterAll(async () => {
  await broker?.stop();
  await fixture?.stop();
  await test?.stop();
});

async function due(refresh: 'self_refresh' | 'none'): Promise<void> {
  fixture.fake.configureAuth({ refresh, warnLeadMs: WEEK_MS });
  accountId = await fixture.connectAccount(fixture.appId, {
    value: { token: 'old' },
    accessExpiresAt: Temporal.Now.instant().add({ hours: 24 }),
  });
  const row = await fixture.owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('account_credentials')
      .select('id')
      .where('social_account_id', '=', accountId)
      .executeTakeFirstOrThrow(),
  );
  credentialId = row.id;
}

function setStatus(status: string) {
  return fixture.owner.withActor(SYSTEM, (trx) =>
    trx.updateTable('social_accounts').set({ status }).where('id', '=', accountId).execute(),
  );
}

function warnings() {
  return fixture.owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('channel_incidents')
      .select('kind')
      .where('social_account_id', '=', accountId)
      .execute(),
  );
}

function ask(task: 'refresh' | 'warn') {
  const input = { workspaceId: fixture.workspaceId, credentialId, task };
  return askBroker(broker.client, 'credential.refresh', input);
}

const FAILS = {
  kind: 'fail',
  error: { kind: 'transient', code: 'unavailable' },
} as const;

describe('a token of a channel that is gone', () => {
  let before = 0;

  beforeEach(() => {
    before = fixture.fake.refreshes.length;
  });

  it.each(['disconnected', 'needs_reauth'])(
    'is neither refreshed nor warned about when the channel is %s',
    async (status) => {
      await due('self_refresh');
      await setStatus(status);
      expect(await ask('refresh')).toEqual({ result: 'not_due', warning: 'none' });
      expect(fixture.fake.refreshes).toHaveLength(before);
      expect(await warnings()).toEqual([]);
    },
  );

  it('gets no warning when it cannot be refreshed', async () => {
    await due('none');
    await setStatus('disconnected');
    expect(await ask('warn')).toEqual({ result: 'not_due', warning: 'none' });
    expect(await warnings()).toEqual([]);
  });

  it('gets no warning when the channel is disconnected or wiped during a failed refresh', async () => {
    for (const during of [
      () => setStatus('disconnected'),
      () =>
        fixture.owner.withActor(SYSTEM, (trx) =>
          trx.deleteFrom('account_credentials').where('id', '=', credentialId).execute(),
        ),
    ]) {
      await due('self_refresh');
      fixture.fake.scriptRefresh({
        ...FAILS,
        during: async () => {
          await during();
        },
      });
      expect(await ask('refresh')).toEqual({ result: 'transient', warning: 'none' });
      expect(await warnings()).toEqual([]);
    }
  });

  it('is skipped when the credential is deleted while the network renews it', async () => {
    await due('self_refresh');
    fixture.fake.scriptRefresh({
      kind: 'issue',
      issued: { credentials: { token: 'new' }, grantedScopes: [] },
      during: async () => {
        await fixture.owner.withActor(SYSTEM, (trx) =>
          trx.deleteFrom('account_credentials').where('id', '=', credentialId).execute(),
        );
      },
    });
    expect(await ask('refresh')).toEqual({ result: 'skipped', warning: 'none' });
  });

  it('is warned about while the channel is active', async () => {
    await due('self_refresh');
    fixture.fake.scriptRefresh(FAILS);
    expect(await ask('refresh')).toEqual({ result: 'transient', warning: 'sent' });
    await due('none');
    expect(await ask('warn')).toEqual({ result: 'not_due', warning: 'sent' });
    expect(await warnings()).toEqual([{ kind: 'auth_expiring' }]);
  });
});
