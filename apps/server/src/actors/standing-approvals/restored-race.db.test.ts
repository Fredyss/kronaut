import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterEach, beforeEach, expect, it } from 'vitest';
import {
  type Auth,
  accountA,
  app,
  call,
  create,
  db,
  draft,
  login,
  owner,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import {
  authorizeParams,
  consentAt,
  pkce,
  registerAgent,
} from '../../identity/auth/oauth/testing.ts';
import { setPolicy } from '../../steps/approvals/testing.ts';
import { whileHeld } from '../../testing/lock-wait.ts';
import { markRestored } from '../../testing/restore.ts';
import { connect, granted } from './testing.ts';

let test: TestDatabase;

beforeEach(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  await setPolicy({ mode: 'none', required_approvals: 1, allow_self_approval: true });
});

afterEach(async () => {
  await stopPosts();
  await test?.stop();
});

// The request passed its sign-in check before the restore commits, so only the write itself can notice.
async function duringRestore(request: () => Promise<Response>): Promise<number> {
  const response = await whileHeld(
    owner,
    (trx) => sql`select instance_mark_restored()`.execute(trx),
    request,
  );
  return response.status;
}

async function restored(): Promise<Auth> {
  await markRestored(db, test.operatorUrl);
  return await login('owner');
}

it('RES-01 a session that a restore is ending makes no key', async () => {
  const auth = await restored();
  const body = { name: 'Late', scopes: ['channels:read'] };
  expect(await duringRestore(() => call('POST', 'grants', auth, body))).toBe(401);
});

it('RES-01 a session that a restore is ending confirms no agent', async () => {
  const agent = await connect();
  const auth = await restored();
  const path = `agent-auth/connected/${agent.publicId}/confirm`;
  expect(await duringRestore(() => call('POST', path, auth))).toBe(401);
});

it('RES-01 a session that a restore is ending confirms no standing approval', async () => {
  const agent = await connect();
  const [standing] = await granted(agent);
  const auth = await restored();
  const confirmed = await call('POST', `agent-auth/connected/${agent.publicId}/confirm`, auth);
  expect(confirmed.status).toBe(204);
  const path = `standing-approvals/${standing?.id}/confirm`;
  expect(await duringRestore(() => call('POST', path, auth))).toBe(401);
});

it('RES-01 a session that a restore is ending grants no standing approval', async () => {
  const auth = await restored();
  const key = await call('POST', 'grants', auth, { name: 'Agent', scopes: ['posts:schedule'] });
  const { id } = (await key.json()) as { id: string };
  const body = {
    grantId: id,
    channelIds: [accountA],
    windowEnd: new Date(Date.now() + 86_400_000).toISOString(),
  };
  expect(await duringRestore(() => call('POST', 'standing-approvals', auth, body))).toBe(401);
});

it('RES-01 a session that a restore is ending consents to no connection', async () => {
  const { cookie } = (await restored()) as { cookie: string };
  const clientId = await registerAgent(app);
  const body = {
    ...authorizeParams(clientId, workspaceId, pkce().challenge),
    scopes: ['posts:draft'],
  };
  expect(await duringRestore(() => consentAt(app, cookie, workspaceId, body))).toBe(401);
});

it('REV-02 a session that a restore is ending makes no review link', async () => {
  const auth = await restored();
  const post = await create(auth, draft());
  const body = {
    postIds: [post.id],
    inviteeEmail: 'client@outside.test',
    expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
  };
  expect(await duringRestore(() => call('POST', 'review-links', auth, body))).toBe(401);
});
