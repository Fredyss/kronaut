import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { lines, root } from '../../access/channels/testing.ts';
import type { BrokerActionName } from '../../base/broker/actions.ts';
import { deriveHttpKeys } from '../../base/http/pipeline/kernel.ts';
import { PASSWORD } from '../../base/http/testing.ts';
import { printSetupLink } from '../../identity/auth/second-factor/setup-link.ts';
import { codeOfSecret } from '../../identity/auth/second-factor/testing.ts';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { keepSecret, OTHER_SERVER } from './testing/network.ts';
import {
  type Channel,
  connected,
  disconnected,
  draftOf,
  inTwoHours,
  type Person,
  person,
  shortenerOf,
} from './testing/party.ts';
import { type Processes, type Reply, send, startProcesses } from './testing/processes.ts';
import {
  answers,
  ask,
  expectNoSecret,
  forget,
  rows,
  startMisuse,
  stopMisuse,
} from './testing/rig.ts';

const OPENAPI = resolve(import.meta.dirname, '../../../../../packages/contract/openapi.json');
const { paths } = JSON.parse(readFileSync(OPENAPI, 'utf8')) as {
  readonly paths: Readonly<Record<string, object>>;
};
// Without the refresh of tokens: the networks that have one are real, and these processes would call them.
const DRIVEN = [
  CRON_TASKS.accountCapabilitiesRefresh,
  CRON_TASKS.analyticsPull,
  CRON_TASKS.credentialRetention,
  CRON_TASKS.publishDueSweep,
  CRON_TASKS.shortLinkClicks,
  CRON_TASKS.webhookDelivery,
];

// What the routes and the jobs have to ask the broker for, or the test shows nothing.
const ASKED: readonly BrokerActionName[] = [
  'analytics.account',
  'app.register',
  'app.replace_secret',
  'channel.capabilities',
  'channel.connect_start',
  'channel.disconnect',
  'channel.drop_data',
  'channel.revoke',
  'links.clicks',
  'links.ensure',
  'publish.run',
  'shortener.check',
  'totp.check',
  'totp.start',
  'webhook.change_url',
  'webhook.create',
  'webhook.deliver',
  'webhook.rotate',
];

// An owner sees the address of a webhook, so only the logs may not have what is in it.
const URL_TOKEN = 'token-in-a-webhook-address';

let test: TestDatabase;
let me: Person;
let channel: Channel;
let running: Processes;
let cookie = '';

beforeAll(async () => {
  test = await startTestDatabase();
  await startMisuse(test);
  me = await person('both');
  channel = await connected(me, 'mastodon', OTHER_SERVER);
  await rows(sql`update social_accounts set capabilities = '{}' where id = ${channel.accountId}`);
  await disconnected(me, await connected(me, 'facebook'), 60);
  const apiKey = keepSecret(`kutt-CANARY-${me.name}`, me.name);
  const kutt = { provider: 'kutt' as const, baseUrl: 'https://links.invalid' };
  await ask(me.name, 'shortener.save', { ...shortenerOf(me, apiKey), ...kutt, who: me.who });
  running = await startProcesses(test);
});

afterAll(async () => {
  await running?.stop();
  await stopMisuse();
  await test?.stop();
});

type Json = Record<string, unknown>;

interface Visit extends Reply {
  readonly json: Json;
}

async function visit(method: string, path: string, body?: object): Promise<Visit> {
  const headers = {
    ...{ cookie, origin: running.origin },
    ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    ...(method === 'GET' ? {} : { 'idempotency-key': randomUUID() }),
  };
  const sent = body === undefined ? undefined : JSON.stringify(body);
  const reply = await send(method, `${running.origin}${path}`, headers, sent);
  const { status, text } = reply;
  answers.push(text, reply.headers.location ?? '');
  expect(status, `${method} ${path}: ${text}`).not.toBe(500);
  const isJson = reply.headers['content-type']?.startsWith('application/json') === true;
  return { ...reply, json: isJson && text !== '' ? JSON.parse(text) : {} };
}

const inWorkspace = (path: string) =>
  `/v1/workspaces/${encodePublicId('workspace', me.workspaceId)}/${path}`;

// Checks this answer and all before it. `shown` are the secrets it alone may hold.
async function visited(method: string, path: string, body?: object): Promise<Json> {
  const { status, json } = await visit(method, path, body);
  expect(status, `${method} ${path}: ${JSON.stringify(json)}`).toBeLessThan(300);
  expectNoSecret(`${method} ${path}`);
  return json;
}

async function secretFrom(path: string, body?: object): Promise<Json> {
  const { status, json } = await visit('POST', path, body);
  expect(status, `${path}: ${JSON.stringify(json)}`).toBeLessThan(300);
  const secret = keepSecret(String(json.secret), me.name);
  expectNoSecret(path, [secret]);
  answers.length = 0;
  return json;
}

const cookieOf = ({ headers }: Reply) => headers['set-cookie']?.[0]?.split(';')[0] ?? '';

async function logIn(): Promise<void> {
  const email = `${me.name}@example.test`;
  const wrong = keepSecret('CANARY wrong password', me.name);
  expect((await visit('POST', '/v1/auth/login', { email, password: wrong })).status).toBe(401);
  const body = { email, password: keepSecret(PASSWORD, me.name) };
  await visited('POST', '/v1/auth/login', body);
}

// A session that may set up an authenticator app, which `kronaut` on the server gives a link for.
async function openSetupLink(): Promise<void> {
  const issue = {
    ...{ userId: me.userId, now: Temporal.Now.instant() },
    publicUrl: new URL(running.origin),
  };
  const key = deriveHttpKeys(running.secret).setupLink;
  const printed = await root.withActor({ kind: 'cli' }, (trx) => printSetupLink(trx, key, issue));
  if (printed.kind !== 'link') throw new Error(printed.kind);
  const token = keepSecret(printed.link.split('token=')[1] ?? '', me.name);
  const opened = await visit('POST', '/v1/auth/setup-link/open', { token, password: PASSWORD });
  expect(opened.status).toBe(204);
  cookie = cookieOf(opened);
  keepSecret(cookie.split('=')[1] ?? '', me.name);
}

async function driveAuthenticator(): Promise<void> {
  await openSetupLink();
  const { setup, secret } = await secretFrom('/v1/auth/totp/start', {});
  const code = codeOfSecret(String(secret), Temporal.Now.instant());
  const confirmed = await visit('POST', '/v1/auth/totp/confirm', { setup, code });
  expect(confirmed.status, confirmed.text).toBe(200);
  cookie = cookieOf(confirmed) || cookie;
  const codes = (confirmed.json.recoveryCodes as string[]).map((one) => keepSecret(one, me.name));
  expectNoSecret('/v1/auth/totp/confirm', codes);
  answers.length = 0;
}

async function driveWebhook(): Promise<string> {
  const url = `https://hooks.invalid/in?key=${URL_TOKEN}`;
  const made = await secretFrom(inWorkspace('webhooks'), {
    url,
    events: ['destination.published'],
  });
  const hook = `webhooks/${made.id}`;
  await secretFrom(inWorkspace(`${hook}/rotate-secret`));
  await secretFrom(inWorkspace(`${hook}/change-url`), { url: `${url}&moved=1` });
  await visited('POST', inWorkspace(`${hook}/test`));
  return String(made.id);
}

async function schedulePost(text: string): Promise<string> {
  const draft = await visited('POST', inWorkspace('posts'), draftOf(channel, text));
  await visited('POST', inWorkspace(`posts/${draft.id}/schedule`), inTwoHours(draft.version));
  return String(draft.id);
}

async function driveChannels(): Promise<void> {
  const secret = (label: string) => keepSecret(`CANARY-app-${label}`, me.name);
  const app = { provider: 'x_com', clientId: 'x-client-both', clientSecret: secret('first') };
  await visited('POST', inWorkspace('provider-apps'), app);
  const replaced = { clientSecret: secret('second') };
  await visited('PUT', inWorkspace('provider-apps/x_com/secret'), replaced);
  await visited('POST', inWorkspace('channels/connect'), { provider: 'x_com' });
  const unknown = { provider: 'mastodon', instance: 'unknown.invalid' };
  expect((await visit('POST', inWorkspace('channels/connect'), unknown)).status).toBe(503);
  const query = `code=${keepSecret('CANARY_code', me.name)}&state=CANARY_state`;
  await visit('GET', `/v1/oauth/mastodon/callback/${OTHER_SERVER}?${query}`);
  await visit('GET', `/v1/oauth/x_com/callback?${query}`);
  const { status } = await visit('PATCH', inWorkspace('link-shortener'), { domain: 'go.invalid' });
  expect(status).toBe(422);
}

async function readEverything(ids: Readonly<Record<string, string>>): Promise<number> {
  let read = 0;
  for (const [path, methods] of Object.entries(paths)) {
    const url = path.replaceAll(/\{(\w+)\}/g, (whole, name: string) => ids[name] ?? whole);
    if (!('get' in methods) || url.includes('{')) continue;
    if ((await visit('GET', url)).status === 200) read += 1;
  }
  return read;
}

async function runJobs(tasks: readonly string[]): Promise<void> {
  for (const task of tasks) await rows(sql`select graphile_worker.add_job(${task}, '{}'::json)`);
  await vi.waitFor(
    async () => {
      const waiting = await rows(sql<{ task: string }>`
        select task_identifier as task from graphile_worker.jobs
         where locked_at is not null or (attempts = 0 and run_at <= now())`);
      expect(waiting).toEqual([]);
    },
    { timeout: 30_000, interval: 200 },
  );
}

async function makePostsDue(): Promise<void> {
  await rows(sql`
    update post_destinations
       set run_at = now() - interval '1 minute', scheduled_at = now() - interval '1 minute',
           version = version + 1`);
  await rows(sql`
    select graphile_worker.reschedule_jobs(array_agg(id), now())
      from graphile_worker.jobs where task_identifier = 'publish'`);
}

describe('the app and the broker as two processes', () => {
  it('show no secret in an answer or a log line (SEC-01, SEC-08)', async () => {
    forget();
    await logIn();
    await driveAuthenticator();
    const webhookId = await driveWebhook();
    const postId = await schedulePost('Hi');
    await schedulePost('Read https://example.org/long');
    await driveChannels();
    await makePostsDue();
    await runJobs(DRIVEN);
    const channelId = encodePublicId('socialAccount', channel.accountId);
    const workspaceId = encodePublicId('workspace', me.workspaceId);
    const read = await readEverything({ workspaceId, channelId, webhookId, postId });
    expect(read).toBeGreaterThan(30);
    await visited('POST', inWorkspace('exports'));
    await visited('POST', inWorkspace(`channels/${channelId}/disconnect`));
    await runJobs([]);
    await running.stop();

    const [app, broker] = [running.output.app(), running.output.broker()];
    for (const action of ASKED) expect(broker).toContain(`"action":"${action}"`);
    expect(app).toContain('webhook delivery failed');
    expect(app + broker).not.toContain(URL_TOKEN);
    lines.push(app, broker);
    expectNoSecret('both processes');
  });
});
