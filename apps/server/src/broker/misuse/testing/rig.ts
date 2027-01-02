import type { ProviderRuntime } from '@kronaut/core';
import { createDatabase, type Database } from '@kronaut/db';
import { manifests } from '@kronaut/providers/manifests';
import { runtimes } from '@kronaut/providers/runtime';
import type { Hono } from 'hono';
import { type RawBuilder, sql } from 'kysely';
import { pino } from 'pino';
import { expect } from 'vitest';
import {
  instanceWith,
  keyDeps,
  keyring,
  lines,
  root,
  startConnect,
  stopConnect,
} from '../../../access/channels/testing.ts';
import { registerSecretApp } from '../../../actors/cli/provider-apps.ts';
import type { BrokerActionName, BrokerAnswer, BrokerInput } from '../../../base/broker/actions.ts';
import { type BrokerClient, createBrokerClient, inProcess } from '../../../base/broker/client.ts';
import { createDispatch } from '../../../base/broker/dispatch.ts';
import type { Exchange } from '../../../base/broker/wire.ts';
import { BASE } from '../../../base/http/testing.ts';
import { createProviderRegistry } from '../../../base/providers/providers.ts';
import { brokerHandlers } from '../../../start-broker.ts';
import { FAKE_PROVIDER, type FixtureUrls } from '../../../steps/publish/testing.ts';
import { testFiles } from '../../../testing/broker.ts';
import { answersFor, echoingNetwork, keepSecret, secrets, sent } from './network.ts';

const SERVER_APPS = {
  facebook: { clientId: '1234567890', host: 'graph.facebook.com' },
  tiktok: { clientId: 'tiktokclient1234', host: 'open.tiktokapis.com' },
  youtube: { clientId: '1234-abc.apps.googleusercontent.com', host: 'oauth2.googleapis.com' },
} as const;

export const answers: string[] = [];
export let client: BrokerClient;
export let instance: Hono;
let brokerDb: Database | undefined;
// Where the broker finds the files of the library.
export const files = testFiles();

const unused = () => Promise.reject(new Error('not used'));
const fakeRuntime: ProviderRuntime = {
  id: FAKE_PROVIDER,
  parseCredentials: (value) => value,
  connectStart: unused,
  connectFinish: unused,
  publish: unused,
};

function recording(exchange: Exchange): Exchange {
  return async (line, deadlineMs, gone) => {
    const reply = await exchange(line, deadlineMs, gone);
    if (reply.kind === 'line') answers.push(reply.line);
    return reply;
  };
}

export function appSecretOf(provider: keyof typeof SERVER_APPS): string {
  return keepSecret(`CANARY-app-of-${provider}`, 'server', SERVER_APPS[provider].host);
}

export async function startMisuse(test: FixtureUrls): Promise<void> {
  const extra = manifests.map((manifest) => {
    const runtime = runtimes.find(({ id }) => id === manifest.id);
    if (runtime === undefined) throw new Error(`no runtime for ${manifest.id}`);
    return { manifest, runtime };
  });
  await startConnect(test, fakeRuntime, extra);
  brokerDb = createDatabase({ connectionString: test.brokerUrl });
  const logger = pino({ level: 'debug' }, { write: (line: string) => lines.push(line) });
  const handlers = brokerHandlers({
    db: brokerDb,
    keyring,
    providers: createProviderRegistry(manifests, runtimes, ({ id }) => echoingNetwork(id)),
    publicBaseUrl: BASE,
    logger,
    files,
    webhookHttp: echoingNetwork('webhook'),
    shortenerHttp: echoingNetwork('shortener'),
  });
  client = createBrokerClient(recording(inProcess(createDispatch(handlers, logger))));
  instance = instanceWith(client);
  for (const provider of ['facebook', 'tiktok', 'youtube'] as const) {
    const { clientId } = SERVER_APPS[provider];
    await registerSecretApp(keyDeps(), provider, clientId, appSecretOf(provider));
  }
}

export async function stopMisuse(): Promise<void> {
  await brokerDb?.destroy();
  await stopConnect();
}

export async function rows<T>(query: RawBuilder<T>): Promise<T[]> {
  return root.withActor({ kind: 'cli' }, async (trx) => (await query.execute(trx)).rows);
}

// The date of a deletion can't be set back, so the trigger that keeps it is off here.
export async function closedLongAgo(workspaceId: string): Promise<void> {
  await root.withActor({ kind: 'cli' }, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await sql`update workspaces set deletion_requested_at = now() - interval '8 days'
               where id = ${workspaceId}`.execute(trx);
  });
}

export async function ask<N extends BrokerActionName>(
  owner: string,
  name: N,
  input: BrokerInput<N>,
): Promise<BrokerAnswer<N>> {
  answersFor(owner);
  const outcome = await client.call(name, input);
  if (outcome.kind !== 'answer') throw new Error(`${name}: ${JSON.stringify(outcome)}`);
  return outcome.answer;
}

function forms(secret: string): string[] {
  const form = new URLSearchParams({ s: secret }).toString().slice(2);
  const bytes = Buffer.from(secret, 'utf8');
  const whole = Math.floor(secret.length / 3) * 4;
  return [
    secret,
    encodeURIComponent(secret),
    form,
    bytes.toString('base64').slice(0, whole),
    bytes.toString('base64url').slice(0, whole),
  ];
}

// `shownOnce` is what this very answer made for a person to copy.
export function expectNoSecret(what: string, shownOnce: readonly string[] = []): void {
  const told = [...answers, ...lines].join('\n');
  for (const { text, owner } of secrets) {
    if (shownOnce.includes(text)) continue;
    for (const form of forms(text)) {
      expect(told.includes(form), `${what} shows a secret of ${owner}: ${text}`).toBe(false);
    }
  }
}

// Of the secrets in a request, each one is the asking workspace's or its server app's, and at home there.
export function expectSecretsAtHome(what: string, owner: string): string[] {
  const used: string[] = [];
  for (const { host, text } of sent) {
    for (const secret of secrets.filter((known) => text.includes(known.text))) {
      used.push(secret.text);
      expect([owner, 'server'], `${what} used ${secret.text}`).toContain(secret.owner);
      expect(secret.hosts, `${what} sent ${secret.text} to ${host}`).toContain(host);
    }
  }
  return used;
}

export function forget(): void {
  sent.length = 0;
  answers.length = 0;
  lines.length = 0;
}

const TABLES = [
  'account_credentials',
  'channel_connects',
  'destination_covers',
  'destination_sends',
  'link_shorteners',
  'provider_apps',
  'short_links',
  'social_accounts',
  'webhook_endpoints',
] as const;

// Everything stored for a workspace and a person that only the broker writes.
export async function stored(workspaceId: string, userId: string): Promise<string[]> {
  const read = (table: string, where: ReturnType<typeof sql>) =>
    sql<{ row: string }>`select to_jsonb(t)::text as row from ${sql.table(table)} t where ${where}`;
  const queries = [
    ...TABLES.map((table) => read(table, sql`workspace_id = ${workspaceId}`)),
    read('user_totp_seeds', sql`user_id = ${userId}`),
  ];
  const found = await Promise.all(queries.map(rows));
  return found
    .flatMap((list, at) => list.map(({ row }) => `${TABLES[at] ?? 'user_totp_seeds'} ${row}`))
    .toSorted();
}
