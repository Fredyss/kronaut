import { randomUUID } from 'node:crypto';
import { decodePublicId } from '@kronaut/core';
import { type Actor, createDatabase } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { HttpClient } from '@kronaut/egress';
import { type RawBuilder, sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { BrokerClient } from '../../base/broker/client.ts';
import { loginAs } from '../../base/http/testing.ts';
import { whileHeld } from '../../testing/lock-wait.ts';
import { channelExpiringEvent } from './channel-events.ts';
import { claimDelivery } from './delivery/claim.ts';
import { BATCH, deliverWebhooks } from './delivery/deliver.ts';
import { MAX_ATTEMPTS } from './delivery/schedule.ts';
import { writeWebhookEvent } from './events.ts';
import { callHooks, type HookFixture, SYSTEM, startHooks, stopHooks } from './testing.ts';

const CLI: Actor = { kind: 'cli' };
const URL_OF = 'https://hooks.example.test/restored';
const sent: string[] = [];

const http: HttpClient = {
  async request(_url, init) {
    sent.push(init?.headers?.['webhook-id'] ?? '');
    const unread = (): never => {
      throw new Error('unread');
    };
    return {
      status: 200,
      headers: new Headers(),
      url: URL_OF,
      redirected: false,
      bytes: unread,
      text: unread,
      json: unread,
      chunks: unread,
      discard: () => {},
    };
  },
  fetch: () => Promise.reject(new Error('not used')),
};

let test: TestDatabase;
let fixture: HookFixture;

beforeAll(async () => {
  test = await startTestDatabase();
  fixture = await startHooks(test, { webhookHttp: http });
});

afterAll(async () => {
  await stopHooks(fixture);
  await test?.stop();
});

beforeEach(async () => {
  sent.length = 0;
  await asOwner(sql`delete from webhook_endpoints`);
});

function asOwner<T>(query: RawBuilder<T>, actor: Actor = SYSTEM): Promise<T[]> {
  return fixture.root.withActor(actor, async (trx) => (await query.execute(trx)).rows);
}

function call(method: 'GET' | 'POST' | 'PATCH', path = '', body?: Record<string, unknown>) {
  const request = { method, path, ...(body === undefined ? {} : { body }) };
  return callHooks(fixture, { cookie: fixture.cookies.owner }, request);
}

async function endpoint(): Promise<string> {
  const body = { url: URL_OF, events: ['channel.expiring'] };
  const created = await call('POST', '', body);
  expect(created.status).toBe(201);
  return String(created.json?.id);
}

// The part of a restore these tests are about; a whole one would also end their sessions.
async function restore(): Promise<void> {
  const operator = createDatabase({ connectionString: test.ownerUrl });
  try {
    await operator.withActor(CLI, (trx) => sql`select restore_pause_webhooks()`.execute(trx));
  } finally {
    await operator.destroy();
  }
}

async function publishing(paused: boolean): Promise<void> {
  const reason = paused ? 'restore_quarantine' : null;
  await asOwner(
    sql`insert into instance_state (instance_id, publishing_paused, paused_reason)
        values (gen_random_uuid(), ${paused}, ${reason})
        on conflict (singleton) do update
           set publishing_paused = excluded.publishing_paused, paused_reason = excluded.paused_reason`,
    CLI,
  );
}

async function event(): Promise<void> {
  await fixture.db.withTenant(fixture.workspaceId, SYSTEM, (trx) =>
    writeWebhookEvent(
      trx,
      channelExpiringEvent(fixture.workspaceId, randomUUID(), {
        social_account_id: randomUUID(),
        provider: 'fake',
        expires_at: '2026-12-31T00:00:00Z',
      }),
    ),
  );
}

async function deliver(): Promise<number> {
  const before = sent.length;
  const { db, broker, logger } = fixture;
  await deliverWebhooks({ db, broker, logger, now: () => Temporal.Now.instant() });
  return sent.length - before;
}

async function states(): Promise<string[]> {
  const rows = await asOwner(sql<{ state: string }>`select state from webhook_deliveries`);
  return rows.map(({ state }) => state);
}

async function pausedCount(): Promise<unknown> {
  const { json } = await callHooks(
    fixture,
    { cookie: fixture.cookies.owner },
    { method: 'GET', path: '/../grants/paused' },
  );
  return json?.webhooks;
}

describe('RES-04 a webhook endpoint after a restore', () => {
  it('sends nothing until it is confirmed, then everything that waited', async () => {
    const id = await endpoint();
    await event();
    await restore();
    await event();
    expect(await asOwner(sql`select * from sweep_due_webhook_deliveries(10)`)).toEqual([]);
    expect(await deliver()).toBe(0);
    expect(await states()).toEqual(['pending', 'pending']);
    expect((await call('GET')).json).toMatchObject({
      items: [{ id, enabled: true, paused: true }],
    });
    expect(await pausedCount()).toBe(1);

    expect((await call('POST', `/${id}/confirm`)).status).toBe(204);
    expect(await deliver()).toBe(2);
    expect((await call('GET')).json).toMatchObject({ items: [{ id, paused: false }] });
    expect(await pausedCount()).toBe(0);
    const audit = sql`select actor_kind from audit_events where action = 'webhook_endpoint.confirmed'
      and resource_id = ${decodePublicId('webhookEndpoint', id)}`;
    expect(await asOwner(audit)).toEqual([{ actor_kind: 'user' }]);

    expect((await call('POST', `/${id}/confirm`)).status).toBe(204);
    expect(await asOwner(audit)).toHaveLength(1);
  });

  it('sends nothing after the confirmation either while publishing is paused', async () => {
    const id = await endpoint();
    await event();
    await restore();
    await publishing(true);
    expect((await call('POST', `/${id}/confirm`)).status).toBe(204);
    expect(await deliver()).toBe(0);
    await publishing(false);
    expect(await deliver()).toBe(1);
  });

  it.each([
    ['a new endpoint', 'POST', () => '', { url: URL_OF, events: ['post.approved'] }],
    ['a new secret', 'POST', (id: string) => `/${id}/rotate-secret`, undefined],
    ['a change', 'PATCH', (id: string) => `/${id}`, { description: 'stolen' }],
    ['a new URL', 'POST', (id: string) => `/${id}/change-url`, { url: `${URL_OF}/stolen` }],
    ['a confirmation', 'POST', (id: string) => `/${id}/confirm`, undefined],
    ['a removal', 'DELETE', (id: string) => `/${id}`, undefined],
    ['a test event', 'POST', (id: string) => `/${id}/test`, undefined],
  ] as const)(
    'gives %s to no session that the restore ended meanwhile',
    async (what, method, path, body) => {
      const id = await endpoint();
      if (what === 'a confirmation') await restore();
      const now = () =>
        asOwner(
          sql`select id, url, description, secret_ciphertext, paused_at from webhook_endpoints`,
        );
      const before = await now();
      const { cookie } = await loginAs(fixture.app, 'admin');
      const request = { method, path: path(id), ...(body === undefined ? {} : { body }) };
      const answer = await whileHeld(
        fixture.root,
        (trx) =>
          sql`delete from sessions where id = (select id from sessions order by created_at desc limit 1)`.execute(
            trx,
          ),
        () => callHooks(fixture, { cookie }, request),
      );
      expect(answer.status).toBe(401);
      expect(await now()).toEqual(before);
      expect(await states()).toEqual([]);
    },
  );

  it('can be removed while it is paused, with what waited', async () => {
    const id = await endpoint();
    await event();
    await restore();
    const request = { method: 'DELETE', path: `/${id}` } as const;
    expect((await callHooks(fixture, { cookie: fixture.cookies.owner }, request)).status).toBe(204);
    expect(await states()).toEqual([]);
  });

  it('holds a delivery the sweep had already picked', async () => {
    await endpoint();
    await event();
    await restore();
    const [row] = await asOwner(sql<{ id: string }>`select id from webhook_deliveries`);
    const picked = { workspaceId: fixture.workspaceId, id: row?.id ?? '' };
    expect(await claimDelivery(fixture.db, picked)).toBeNull();
    expect(await states()).toEqual(['pending']);
  });

  it('is not sent by the broker when the restore comes after the claim', async () => {
    await endpoint();
    await event();
    const [row] = await asOwner(sql<{ id: string }>`select id from webhook_deliveries`);
    const { workspaceId, db, broker } = fixture;
    const deliveryId = row?.id ?? '';
    const claimed = await claimDelivery(db, { workspaceId, id: deliveryId });
    expect(claimed?.attempt).toBe(1);
    await restore();
    const reply = await broker.call('webhook.deliver', { workspaceId, deliveryId, attempt: 1 });
    expect(reply).toEqual({ kind: 'answer', answer: { kind: 'stale' } });
    expect(sent).toEqual([]);
  });

  it('keeps its last attempt when the restore comes between the claim and the send', async () => {
    const id = await endpoint();
    await event();
    await asOwner(
      sql`update webhook_deliveries set state = 'retry_wait', attempt_count = ${MAX_ATTEMPTS - 1}`,
    );
    const { db, broker, logger } = fixture;
    const pausing: BrokerClient = {
      call: async (name, input) => {
        if (name === 'webhook.deliver') await restore();
        return await broker.call(name, input);
      },
    };
    await deliverWebhooks({ db, broker: pausing, logger, now: () => Temporal.Now.instant() });
    expect(sent).toEqual([]);
    expect(await states()).toEqual(['retry_wait']);
    await call('POST', `/${id}/confirm`);
    expect(await deliver()).toBe(1);
    expect(await states()).toEqual(['delivered']);
  });

  it('leaves the whole batch to other endpoints, however much waits', async () => {
    await endpoint();
    for (let n = 0; n <= BATCH; n += 1) await event();
    await restore();
    await endpoint();
    await event();
    expect(await deliver()).toBe(1);
  });

  it('is not released by a change, a new secret or turning it off and on, and takes no test', async () => {
    const id = await endpoint();
    await call('PATCH', `/${id}`, { enabled: false });
    await restore();
    expect(await pausedCount()).toBe(0);
    expect((await call('PATCH', `/${id}`, { enabled: true })).json).toMatchObject({
      enabled: true,
      paused: true,
    });
    const moved = await call('POST', `/${id}/change-url`, { url: `${URL_OF}/new` });
    expect(moved.json).toMatchObject({ paused: true });
    expect((await call('POST', `/${id}/rotate-secret`)).json).toMatchObject({ paused: true });
    await event();
    expect(await deliver()).toBe(0);
    const refused = await call('POST', `/${id}/test`);
    expect(refused.status).toBe(409);
    expect(refused.text).toContain('endpoint_paused');
  });

  it('pauses no endpoint made after the restore, and all again at the next one', async () => {
    const old = await endpoint();
    await restore();
    const fresh = await endpoint();
    const paused = async () => {
      const items = (await call('GET')).json?.items as { id: string; paused: boolean }[];
      return items.filter((item) => item.paused).map((item) => item.id);
    };
    expect(await paused()).toEqual([old]);
    await call('POST', `/${old}/confirm`);
    await restore();
    expect((await paused()).toSorted()).toEqual([old, fresh].toSorted());
  });

  it('starts the failure count anew', async () => {
    const id = await endpoint();
    await asOwner(
      sql`update webhook_endpoints set consecutive_failures = 3, failing_since = now() - interval '9 days'`,
    );
    await restore();
    await call('POST', `/${id}/confirm`);
    expect((await call('GET')).json).toMatchObject({
      items: [{ enabled: true, consecutiveFailures: 0, failingSince: null }],
    });
  });

  it('is confirmed only by an owner or admin of this workspace with a recent sign-in', async () => {
    const id = await endpoint();
    await restore();
    const { cookies, grantToken, otherWorkspaceId } = fixture;
    const request = { method: 'POST', path: `/${id}/confirm` } as const;
    expect((await callHooks(fixture, { cookie: cookies.editor }, request)).status).toBe(403);
    expect((await callHooks(fixture, { bearer: grantToken }, request)).status).toBe(401);
    const other = { ...request, workspaceId: otherWorkspaceId };
    expect((await callHooks(fixture, { cookie: cookies.outsider }, other)).status).toBe(404);
    const reach = (scope: string) =>
      asOwner(
        sql`update memberships set resource_scope = ${scope}
             where workspace_id = ${fixture.workspaceId} and role = 'admin'`,
      );
    await reach('restricted');
    const partial = await callHooks(fixture, { cookie: cookies.admin }, request);
    expect(partial.status).toBe(403);
    expect(partial.text).toContain('out_of_scope');
    await reach('workspace');
    const old = (minutes: number) =>
      asOwner(
        sql`update sessions set reauthenticated_at = now() - make_interval(mins => ${minutes})`,
      );
    await old(11);
    const stale = await callHooks(fixture, { cookie: cookies.admin }, request);
    expect(stale.status).toBe(403);
    expect(stale.text).toContain('reauth_required');
    await old(0);
    expect((await callHooks(fixture, { cookie: cookies.admin }, request)).status).toBe(204);
  });

  it.each([
    ['the system', SYSTEM],
    ['the command line', CLI],
    ['a stranger', { kind: 'user', id: randomUUID() }],
  ] as const)('stays paused in the database for %s', async (_, actor) => {
    const endpointId = decodePublicId('webhookEndpoint', await endpoint()) ?? '';
    await restore();
    const lift = (trx: Parameters<Parameters<typeof fixture.db.withTenant>[2]>[0]) =>
      sql`update webhook_endpoints set paused_at = null where id = ${endpointId}`.execute(trx);
    await expect(fixture.db.withTenant(fixture.workspaceId, actor, lift)).rejects.toThrow(
      'only an owner or admin confirms',
    );
    const pause = sql`update webhook_endpoints set paused_at = null`;
    await expect(asOwner(pause)).rejects.toThrow('only an owner or admin confirms');
  });
});
