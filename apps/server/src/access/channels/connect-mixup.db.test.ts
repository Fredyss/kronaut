import { createHash, randomUUID } from 'node:crypto';
import { encodePublicId, type ProviderRuntime } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import type { HttpClient } from '@kronaut/egress';
import { manifests } from '@kronaut/providers/manifests';
import { runtimes } from '@kronaut/providers/runtime';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { respond } from '../../broker/channels/testing.ts';
import { FAKE_PROVIDER } from '../../steps/publish/testing.ts';
import {
  admin,
  adminId,
  app,
  BASE,
  db,
  owner,
  root,
  SYSTEM,
  startConnect,
  stopConnect,
  workspaceId,
} from './testing.ts';

const HONEST = 'honest.example.org';
const HOSTILE = 'hostile.example.net';
const SHARED = `${BASE}/v1/oauth/mastodon/callback`;

let test: TestDatabase;
let otherWorkspace: string;
const registered = new Map<string, string>();
const issued = new Map<string, { address: string; challenge: string }>();
const codesSeen: string[] = [];

const unused = { id: FAKE_PROVIDER } as ProviderRuntime;

function exchange(host: string, form: URLSearchParams): unknown {
  const code = form.get('code') ?? '';
  if (host === HOSTILE) codesSeen.push(code);
  const verifier = form.get('code_verifier') ?? '';
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const grant = issued.get(code);
  if (grant?.challenge !== challenge || grant.address !== form.get('redirect_uri'))
    return undefined;
  return { access_token: 'token-of-the-person', token_type: 'Bearer', scope: 'write' };
}

const servers: HttpClient = {
  async request(input, init = {}) {
    const url = new URL(String(input));
    const body = String(init.body);
    const answers: Record<string, () => unknown> = {
      '/api/v1/apps': () => {
        const [address] = JSON.parse(body).redirect_uris;
        registered.set(url.host, address);
        return { client_id: `app-of-${url.host}`, client_secret: 'secret-of-the-app' };
      },
      '/oauth/token': () => exchange(url.host, new URLSearchParams(body)),
      '/api/v1/accounts/verify_credentials': () => ({ id: '7', username: 'person' }),
      '/api/v2/instance': () => ({ configuration: {} }),
    };
    return respond(url.toString(), answers[url.pathname]?.());
  },
  fetch: () => Promise.reject(new Error('servers are asked with request()')),
};

async function begin(workspace: string, cookie: string, instance: string): Promise<URL> {
  const path = `/v1/workspaces/${encodePublicId('workspace', workspace)}/channels/connect`;
  const response = await app.request(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: BASE, cookie },
    body: JSON.stringify({ provider: 'mastodon', instance }),
  });
  expect(response.status).toBe(200);
  return new URL(((await response.json()) as { authorizationUrl: string }).authorizationUrl);
}

const stateOf = (link: URL) => link.searchParams.get('state') ?? '';

// What the honest server does once the person approves: it answers only to the address it knows.
function approve(link: URL): URL {
  const back = new URL(link.searchParams.get('redirect_uri') ?? '');
  expect(back.toString()).toBe(registered.get(link.host));
  const code = `code-${randomUUID()}`;
  issued.set(code, {
    address: back.toString(),
    challenge: link.searchParams.get('code_challenge') ?? '',
  });
  back.search = new URLSearchParams({ code, state: stateOf(link) }).toString();
  return back;
}

async function follow(url: URL, cookie: string): Promise<URLSearchParams> {
  const response = await app.request(url.toString(), { headers: { cookie } });
  expect(response.status).toBe(303);
  return new URL(response.headers.get('location') ?? '').searchParams;
}

function channels() {
  return root.withActor(SYSTEM, (trx) =>
    trx.selectFrom('social_accounts').select(['workspace_id', 'handle']).execute(),
  );
}

async function mixedUp() {
  const prepared = await begin(otherWorkspace, admin, HONEST);
  const started = await begin(workspaceId, owner, HOSTILE);
  const passedOn = new URL(prepared);
  passedOn.searchParams.set('state', stateOf(started));
  return { prepared, back: approve(passedOn) };
}

beforeAll(async () => {
  test = await startTestDatabase();
  const manifest = manifests.find(({ id }) => id === 'mastodon');
  const runtime = runtimes.find(({ id }) => id === 'mastodon');
  if (manifest === undefined || runtime === undefined) throw new Error('mastodon is missing');
  await startConnect(test, unused, [{ manifest, runtime }], () => servers);
  otherWorkspace = await db.withActor({ kind: 'user', id: adminId }, async (trx) => {
    const { rows } = await sql<{ workspace_id: string }>`
      select workspace_id from provision_organization('Other', 'Other', 'ws-other', 'UTC')
    `.execute(trx);
    return rows[0]?.workspace_id ?? '';
  });
});

afterAll(async () => {
  await stopConnect();
  await test?.stop();
});

describe('a server that passes a person on to another server', () => {
  it('gets no code, and no channel is connected anywhere', async () => {
    const { prepared, back } = await mixedUp();
    expect((await follow(back, owner)).get('error')).toBe('state_invalid');
    expect(codesSeen).toEqual([]);
    const guess = new URL(back);
    guess.searchParams.set('state', stateOf(prepared));
    guess.searchParams.set('code', 'unknown');
    expect((await follow(guess, admin)).get('connected')).toBeNull();
    expect(await channels()).toEqual([]);
  });

  it('gets no code through an app that was registered for the shared address', async () => {
    const { back } = await mixedUp();
    const shared = new URL(`${SHARED}${back.search}`);
    expect((await follow(shared, owner)).get('error')).toBe('state_invalid');
    expect(codesSeen).toEqual([]);
  });

  it('leaves an ordinary connect to the honest server as it is', async () => {
    const back = approve(await begin(workspaceId, owner, HONEST));
    expect((await follow(back, owner)).get('connected')).not.toBeNull();
    expect(await channels()).toEqual([{ workspace_id: workspaceId, handle: `@person@${HONEST}` }]);
    await root.withActor(SYSTEM, (trx) => trx.deleteFrom('social_accounts').execute());
  });
});
