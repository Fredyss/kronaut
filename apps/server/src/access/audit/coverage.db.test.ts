import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type Auth,
  accountA,
  app,
  BASE,
  CLI,
  call,
  create,
  createUser,
  doc,
  draft,
  insertGrant,
  login,
  owner,
  ownerAuth,
  readyMedia,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { connectAgent } from '../../identity/auth/oauth/testing.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

async function recorded(): Promise<Map<string, string>> {
  return await owner.withActor(CLI, async (trx) => {
    const audits = await trx
      .selectFrom('audit_events')
      .select(['id', 'action'])
      .orderBy('id')
      .execute();
    const security = await trx
      .selectFrom('security_events')
      .select(['id', 'kind as action'])
      .orderBy('id')
      .execute();
    return new Map([...audits, ...security].map((row) => [row.id, row.action]));
  });
}

async function writtenBy(write: () => Promise<Response>, status: number): Promise<string[]> {
  const before = await recorded();
  const response = await write();
  expect(response.status).toBe(status);
  return [...(await recorded())].flatMap(([id, action]) => (before.has(id) ? [] : [action]));
}

async function idOf(response: Response): Promise<string> {
  expect(response.status).toBe(201);
  return ((await response.json()) as { id: string }).id;
}

async function newestGrant(): Promise<string> {
  const response = await call('GET', 'grants', ownerAuth);
  const { items } = (await response.json()) as { items: { id: string }[] };
  return items[0]?.id ?? '';
}

function cookieOf(auth: Auth): string {
  if (!('cookie' in auth)) throw new Error('not a session');
  return auth.cookie;
}

describe('audit_coverage of single writes (AUD-01)', () => {
  it('records a sign-in', async () => {
    await createUser('audited');
    const before = await recorded();
    await login('audited');
    const added = [...(await recorded())].filter(([id]) => !before.has(id));
    expect(added.map(([, action]) => action)).toEqual(['auth.login_succeeded']);
  });

  it('records a changed alt text', async () => {
    const patch = () => call('PATCH', `media/${readyMedia}`, ownerAuth, { altText: 'Mačka' });
    expect(await writtenBy(patch, 200)).toEqual(['media.updated']);
  });

  it('records a changed and a deleted saved text', async () => {
    const body = { name: 'Podpis', doc: doc('Text') };
    const path = `saved-texts/${await idOf(await call('POST', 'saved-texts', ownerAuth, body))}`;
    const rename = () => call('PATCH', path, ownerAuth, { name: 'Iný podpis' });
    expect(await writtenBy(rename, 200)).toEqual(['saved_text.updated']);
    const remove = () => call('DELETE', path, ownerAuth);
    expect(await writtenBy(remove, 204)).toEqual(['saved_text.deleted']);
  });

  it('records a comment of a member', async () => {
    const post = await create(ownerAuth, draft());
    const comment = () =>
      call('POST', `posts/${post.id}/comments`, ownerAuth, { body: 'Prosím pozri' });
    expect(await writtenBy(comment, 201)).toEqual(['comment.created']);
  });

  it('records a granted and a revoked standing approval', async () => {
    await insertGrant({ scopes: ['posts:read', 'posts:draft', 'posts:schedule'] });
    const windowEnd = Temporal.Now.instant().add({ hours: 24 }).toString();
    const body = { grantId: await newestGrant(), channelIds: [accountA], windowEnd };
    let granted = '';
    const grant = async () => {
      const response = await call('POST', 'standing-approvals', ownerAuth, body);
      const { items } = (await response.clone().json()) as { items: { id: string }[] };
      granted = items[0]?.id ?? '';
      return response;
    };
    expect(await writtenBy(grant, 201)).toEqual(['standing_approval.granted']);
    const revoke = () => call('POST', `standing-approvals/${granted}/revoke`, ownerAuth);
    expect(await writtenBy(revoke, 204)).toEqual(['standing_approval.revoked']);
  });

  it('records a rotated webhook secret and a test event', async () => {
    const body = { url: 'https://hooks.example.test/x', events: ['post.approved'] };
    const id = await idOf(await call('POST', 'webhooks', ownerAuth, body));
    const rotate = () => call('POST', `webhooks/${id}/rotate-secret`, ownerAuth);
    expect(await writtenBy(rotate, 200)).toEqual(['webhook_endpoint.secret_rotated']);
    const send = () => call('POST', `webhooks/${id}/test`, ownerAuth);
    expect(await writtenBy(send, 202)).toEqual(['webhook_endpoint.tested']);
  });

  it('records an agent that connects and one that disconnects itself', async () => {
    const before = await recorded();
    const agent = await connectAgent(app, cookieOf(ownerAuth), workspaceId);
    const added = [...(await recorded())].filter(([id]) => !before.has(id));
    expect(added.map(([, action]) => action)).toEqual(['grant.created']);
    const disconnect = async () =>
      app.request(`${BASE}/v1/agent-auth/revoke`, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          token: agent.refreshToken,
          client_id: agent.clientId,
        }).toString(),
      });
    expect(await writtenBy(disconnect, 200)).toEqual(['grant.revoked']);
  });
});
