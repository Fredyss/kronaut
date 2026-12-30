import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BASE,
  createTestUser,
  insertTestGrant,
  loginAs,
  PASSWORD,
  provisionTestWorkspace,
  randomGrantToken,
} from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import {
  authorizeParams,
  connectAgent,
  consentAt,
  pkce,
  REDIRECT,
  redeemAt,
  redirectCode,
  registerAgent,
} from '../oauth/testing.ts';
import { issueResetToken } from '../one-time-tokens/reset-token.ts';
import {
  begin,
  codeFor,
  cookieOf,
  eventsOf,
  finish,
  post,
  type SetupRig,
  setupRig,
  withFactor,
} from '../second-factor/testing/setup-rig.ts';
import { NEVER_RESTORED } from '../testing.ts';
import { lockSponsor } from './lock.ts';

const NEW_PASSWORD = 'another long password 42';
const URL_PATH = `${BASE}/v1/me/access-review`;

interface Item {
  readonly id: string;
  readonly kind: string;
  readonly name: string;
  readonly workspaceName: string;
  readonly canRevoke: boolean;
  readonly verifiedHost: string | null;
  readonly redirectHost: string | null;
}

let test: TestDatabase;
let rig: SetupRig;

beforeAll(async () => {
  test = await startTestDatabase();
  rig = setupRig(test);
  await installJobQueue(test.ownerUrl, rig.root);
});

afterAll(async () => {
  await rig?.stop();
  await test?.stop();
});

async function due(cookie: string): Promise<boolean> {
  const response = await rig.instance.app.request(`${BASE}/v1/me`, {
    headers: { cookie: rig.current(cookie) },
  });
  expect(response.status).toBe(200);
  return ((await response.json()) as { accessReviewDue: boolean }).accessReviewDue;
}

async function listed(cookie: string): Promise<Item[]> {
  const response = await rig.instance.app.request(URL_PATH, {
    headers: { cookie: rig.current(cookie) },
  });
  expect(response.status).toBe(200);
  return ((await response.json()) as { items: Item[] }).items;
}

async function confirm(cookie: string, shown: readonly string[]): Promise<number> {
  const response = await rig.instance.app.request(URL_PATH, {
    method: 'POST',
    headers: { cookie: rig.current(cookie), origin: BASE, 'content-type': 'application/json' },
    body: JSON.stringify({ shown }),
  });
  return response.status;
}

async function confirmAll(cookie: string): Promise<number> {
  return await confirm(
    cookie,
    (await listed(cookie)).map(({ id }) => id),
  );
}

async function addKey(workspaceId: string, userId: string): Promise<string> {
  const id = await rig.db.withTenant(workspaceId, { kind: 'user', id: userId }, (trx) =>
    insertTestGrant(trx, rig.instance.deps.keys.grant, randomGrantToken(), {
      workspaceId,
      sponsorUserId: userId,
      scopes: ['posts:read'],
    }),
  );
  return encodePublicId('grant', id);
}

async function owner(label: string) {
  const id = await createTestUser(rig.db, label);
  const workspaceId = await provisionTestWorkspace(rig.db, id, `ws-${label}`);
  return { id, workspaceId, ...(await loginAs(rig.instance.app, label)) };
}

async function changePassword(cookie: string): Promise<void> {
  const body = { currentPassword: PASSWORD, newPassword: NEW_PASSWORD };
  expect((await post(rig, 'password/change', body, cookie)).status).toBe(204);
}

function madeMinutesLater(userId: string, minutes: number) {
  return rig.rows(sql`
    update access_grants set created_at = now() + make_interval(mins => ${minutes})
     where sponsor_user_id = ${userId}`);
}

async function createKey(who: { readonly cookie: string; readonly workspaceId: string }) {
  const path = `/v1/workspaces/${encodePublicId('workspace', who.workspaceId)}/grants`;
  const response = await rig.instance.app.request(`${BASE}${path}`, {
    method: 'POST',
    headers: { cookie: rig.current(who.cookie), origin: BASE, 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'Second', scopes: ['posts:read'] }),
  });
  expect(response.status).toBe(201);
}

async function consentedAgent(who: { readonly cookie: string; readonly workspaceId: string }) {
  const { app } = rig.instance;
  const clientId = await registerAgent(app);
  const { verifier, challenge } = pkce();
  const consent = await consentAt(app, rig.current(who.cookie), who.workspaceId, {
    ...authorizeParams(clientId, who.workspaceId, challenge),
    scopes: [],
  });
  const { redirectUrl } = (await consent.json()) as { redirectUrl: string };
  return async () => {
    const answer = await redeemAt(app, { clientId, code: redirectCode(redirectUrl), verifier });
    expect(answer.status).toBe(200);
  };
}

describe('checking keys and agents after a sign-in change (AUTH-06)', () => {
  it('is asked for after a password change, over every workspace, and once', async () => {
    const who = await owner('changer');
    const second = await provisionTestWorkspace(rig.db, who.id, 'ws-changer-two');
    const key = await addKey(who.workspaceId, who.id);
    const other = await addKey(second, who.id);
    await connectAgent(rig.instance.app, who.cookie, who.workspaceId);
    expect(await due(who.cookie)).toBe(false);
    await changePassword(who.cookie);
    expect(await due(who.cookie)).toBe(true);
    const items = await listed(who.cookie);
    expect(items.map(({ kind, workspaceName }) => `${workspaceName} ${kind}`).sort()).toEqual([
      'ws-changer api_key',
      'ws-changer oauth',
      'ws-changer-two api_key',
    ]);
    expect(items.every(({ canRevoke }) => canRevoke)).toBe(true);
    expect(await confirm(who.cookie, [key, other])).toBe(409);
    expect(await due(who.cookie)).toBe(true);
    expect(await confirmAll(who.cookie)).toBe(204);
    expect(await due(who.cookie)).toBe(false);
    expect((await eventsOf(rig, who.id)).at(-1)).toBe('user.access_reviewed');
  });

  it('is asked for after a reset', async () => {
    const who = await owner('resetter');
    await addKey(who.workspaceId, who.id);
    const [user] = await rig.rows(sql<{ hash: string }>`
      select password_hash as hash from users where id = ${who.id}`);
    const token = issueResetToken(rig.instance.deps.keys.reset, {
      userId: who.id,
      passwordHash: user?.hash ?? null,
      restored: NEVER_RESTORED,
      now: rig.now(),
    });
    expect((await post(rig, 'password', { token, password: NEW_PASSWORD })).status).toBe(200);
    const login = { email: 'resetter@example.test', password: NEW_PASSWORD };
    const cookie = cookieOf(await post(rig, 'login', login));
    expect(await due(cookie)).toBe(true);
    expect(await confirmAll(cookie)).toBe(204);
    expect(await due(cookie)).toBe(false);
  });

  it('is asked for after each change of the second factor', async () => {
    const who = await withFactor(rig, 'factor');
    const workspaceId = await provisionTestWorkspace(rig.db, who.id, 'ws-factor');
    await rig.rows(sql`
      update memberships set role = 'viewer', can_approve = false where user_id = ${who.id}`);
    await addKey(workspaceId, who.id);
    expect(await due(who.cookie)).toBe(true);
    expect(await confirmAll(who.cookie)).toBe(204);
    const proof = (secret: string) => ({ password: PASSWORD, code: codeFor(rig, secret) });
    const replacement = await begin(rig, who.cookie, proof(who.secret));
    await finish(rig, who.cookie, replacement);
    expect(await due(who.cookie)).toBe(true);
    expect(await confirmAll(who.cookie)).toBe(204);
    expect(await due(who.cookie)).toBe(false);
    rig.tick({ seconds: 60 });
    const removed = await post(rig, 'totp/remove', proof(replacement.secret), who.cookie);
    expect(removed.status).toBe(200);
    expect(await due(who.cookie)).toBe(true);
    expect(await confirmAll(who.cookie)).toBe(204);
    await rig.rows(sql`select second_factor_clear(${who.id})`);
    const { cookie } = await loginAs(rig.instance.app, 'factor');
    expect(await due(cookie)).toBe(true);
    expect(await confirmAll(cookie)).toBe(204);
    expect(await due(cookie)).toBe(false);
  });

  it('shows an agent that was allowed before the change and redeemed after it', async () => {
    const who = await owner('redeemed');
    const redeem = await consentedAgent(who);
    await changePassword(who.cookie);
    expect(await due(who.cookie)).toBe(false);
    await redeem();
    expect(await due(who.cookie)).toBe(true);
    expect((await listed(who.cookie)).map(({ kind }) => kind)).toEqual(['oauth']);
  });

  it('asks again when an agent is redeemed after the confirmation', async () => {
    const who = await owner('in-between');
    await addKey(who.workspaceId, who.id);
    const redeem = await consentedAgent(who);
    await changePassword(who.cookie);
    expect(await confirmAll(who.cookie)).toBe(204);
    expect(await due(who.cookie)).toBe(false);
    await redeem();
    expect(await due(who.cookie)).toBe(true);
  });

  it('confirms nothing when an agent is redeemed after the page was loaded', async () => {
    const who = await owner('loaded');
    await addKey(who.workspaceId, who.id);
    const redeem = await consentedAgent(who);
    await changePassword(who.cookie);
    const shown = (await listed(who.cookie)).map(({ id }) => id);
    await redeem();
    expect(await confirm(who.cookie, shown)).toBe(409);
    expect(await due(who.cookie)).toBe(true);
    expect(await confirmAll(who.cookie)).toBe(204);
  });

  it('asks nothing about keys made more than two minutes after the change', async () => {
    const who = await owner('later-key');
    await changePassword(who.cookie);
    const later = await addKey(who.workspaceId, who.id);
    await madeMinutesLater(who.id, 3);
    expect(await due(who.cookie)).toBe(false);
    await madeMinutesLater(who.id, 1);
    expect(await due(who.cookie)).toBe(true);
    expect((await listed(who.cookie)).map(({ id }) => id)).toEqual([later]);
  });

  it('asks nothing after a second way to sign in, which ended no session', async () => {
    const who = await owner('further');
    await addKey(who.workspaceId, who.id);
    const added = (detail: object) =>
      rig.rows(sql`insert into security_events (user_id, kind, detail) values
        (${who.id}, 'user.second_factor_added', ${JSON.stringify(detail)}::jsonb)`);
    await added({ factor: 'passkey', further: true });
    expect(await due(who.cookie)).toBe(false);
    await added({ factor: 'passkey' });
    expect(await due(who.cookie)).toBe(true);
  });

  it('asks nothing after a first password and a first key', async () => {
    const id = await createTestUser(rig.db, 'first-key');
    await rig.rows(sql`update users set password_hash = null where id = ${id}`);
    const workspaceId = await provisionTestWorkspace(rig.db, id, 'ws-first-key');
    const token = issueResetToken(rig.instance.deps.keys.reset, {
      userId: id,
      passwordHash: null,
      restored: NEVER_RESTORED,
      now: rig.now(),
    });
    const cookie = cookieOf(await post(rig, 'password', { token, password: NEW_PASSWORD }));
    await addKey(workspaceId, id);
    expect(await due(cookie)).toBe(false);
  });
});

describe('whose keys and agents it shows (AUTH-06)', () => {
  it('leaves out the keys of others, and says who may not revoke', async () => {
    const boss = await owner('boss');
    const who = await owner('demoted');
    await rig.rows(sql`
      insert into memberships (workspace_id, user_id, role)
      values (${boss.workspaceId}, ${who.id}, 'editor')`);
    await addKey(boss.workspaceId, boss.id);
    const mine = await addKey(boss.workspaceId, who.id);
    const own = await addKey(who.workspaceId, who.id);
    const rights = async () =>
      new Map((await listed(who.cookie)).map(({ id, canRevoke }) => [id, canRevoke]));
    const expected = new Map([
      [mine, false],
      [own, true],
    ]);
    expect(await rights()).toEqual(expected);
    await rig.rows(sql`
      update memberships set role = 'admin', resource_scope = 'restricted'
       where workspace_id = ${boss.workspaceId} and user_id = ${who.id}`);
    expect(await rights()).toEqual(expected);
  });

  it('shows a key of a closed workspace, which nobody can revoke until it is open again', async () => {
    const who = await owner('closed');
    const key = await addKey(who.workspaceId, who.id);
    await rig.rows(sql`
      update workspaces set deletion_requested_at = now() where id = ${who.workspaceId}`);
    expect((await listed(who.cookie)).map(({ id, canRevoke }) => [id, canRevoke])).toEqual([
      [key, false],
    ]);
  });

  it('asks about a key written in the same millisecond as the confirmation', async () => {
    const who = await owner('tie');
    await addKey(who.workspaceId, who.id);
    await changePassword(who.cookie);
    expect(await confirmAll(who.cookie)).toBe(204);
    expect(await due(who.cookie)).toBe(false);
    await rig.rows(sql`
      insert into access_grants (id, workspace_id, kind, name, sponsor_user_id, scopes, created_at)
      select overlay(id::text placing '7000-8000-000000000000' from 15)::uuid,
             ${who.workspaceId}, 'api_key', 'Tie', ${who.id}, '{posts:read}', now()
        from security_events where user_id = ${who.id} and kind = 'user.access_reviewed'`);
    expect(await due(who.cookie)).toBe(true);
  });

  it('shows a key that waits for its confirmation after a restore', async () => {
    const who = await owner('restored');
    const key = await addKey(who.workspaceId, who.id);
    await rig.rows(sql`
      update access_grants set paused_at = now() where sponsor_user_id = ${who.id}`);
    expect((await listed(who.cookie)).map(({ id }) => id)).toEqual([key]);
  });

  it('shows an agent that can no longer renew its access for as long as it still has some', async () => {
    const who = await owner('last-hour');
    await connectAgent(rig.instance.app, who.cookie, who.workspaceId);
    await rig.rows(sql`
      update grant_tokens set expires_at = now()
       where kind = 'refresh' and workspace_id = ${who.workspaceId}`);
    await changePassword(who.cookie);
    expect((await listed(who.cookie)).map(({ kind }) => kind)).toEqual(['oauth']);
    expect(await due(who.cookie)).toBe(true);
  });

  it('says which agent has a checked host and where its sign-in went', async () => {
    const who = await owner('hosts');
    await addKey(who.workspaceId, who.id);
    await connectAgent(rig.instance.app, who.cookie, who.workspaceId);
    const hosts = async () =>
      new Map(
        (await listed(who.cookie)).map((item) => [
          item.kind,
          { checked: item.verifiedHost, wentTo: item.redirectHost },
        ]),
      );
    const wentTo = new URL(REDIRECT).host;
    expect(await hosts()).toEqual(
      new Map([
        ['api_key', { checked: null, wentTo: null }],
        ['oauth', { checked: null, wentTo }],
      ]),
    );
    await rig.rows(sql`
      update access_grants set oauth_client_host = 'agent.example.test'
       where kind = 'oauth' and sponsor_user_id = ${who.id}`);
    expect((await hosts()).get('oauth')).toEqual({ checked: 'agent.example.test', wentTo });
  });

  it('leaves out what is revoked or has expired', async () => {
    const who = await owner('expired');
    await addKey(who.workspaceId, who.id);
    await rig.rows(sql`
      update access_grants set revoked_at = now() where sponsor_user_id = ${who.id}`);
    await addKey(who.workspaceId, who.id);
    await rig.rows(sql`
      update access_grants set expires_at = now()
       where sponsor_user_id = ${who.id} and revoked_at is null`);
    await connectAgent(rig.instance.app, who.cookie, who.workspaceId);
    await rig.rows(sql`
      update grant_tokens set expires_at = now() where workspace_id = ${who.workspaceId}`);
    await changePassword(who.cookie);
    expect(await listed(who.cookie)).toEqual([]);
    expect(await due(who.cookie)).toBe(false);
  });
});

describe('a key made while the person confirms (AUTH-06)', () => {
  it('waits for the key and then confirms nothing', async () => {
    const who = await owner('beside');
    await addKey(who.workspaceId, who.id);
    await changePassword(who.cookie);
    const shown = (await listed(who.cookie)).map(({ id }) => id);
    let answer: Promise<number> | undefined;
    await rig.db.withTenant(who.workspaceId, { kind: 'user', id: who.id }, async (trx) => {
      await lockSponsor(trx, who.id);
      answer = confirm(who.cookie, shown);
      await new Promise((resolve) => setTimeout(resolve, 200));
      await insertTestGrant(trx, rig.instance.deps.keys.grant, randomGrantToken(), {
        workspaceId: who.workspaceId,
        sponsorUserId: who.id,
        scopes: ['posts:read'],
      });
    });
    expect(await answer).toBe(409);
  });

  it.each(['key', 'agent'])(
    'asks about a new %s that waited for the confirmation',
    async (kind) => {
      const who = await owner(`queued-${kind}`);
      const redeem = await consentedAgent(who);
      await changePassword(who.cookie);
      let made = false;
      let making: Promise<void> | undefined;
      await rig.db.withActor({ kind: 'user', id: who.id }, async (trx) => {
        await lockSponsor(trx, who.id);
        making = (kind === 'key' ? createKey(who) : redeem()).then(() => {
          made = true;
        });
        await new Promise((resolve) => setTimeout(resolve, 300));
        expect(made).toBe(false);
        await trx
          .insertInto('security_events')
          .values({ kind: 'user.access_reviewed', user_id: who.id, detail: '{}' })
          .execute();
      });
      await making;
      expect(await due(who.cookie)).toBe(true);
      expect(await listed(who.cookie)).toHaveLength(1);
    },
  );
});
