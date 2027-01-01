import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { db } from '../../../access/channels/testing.ts';
import {
  BASE,
  createTestUser,
  loginAs,
  provisionTestWorkspace,
  requestAs,
} from '../../../base/http/testing.ts';
import { claimDelivery } from '../../../identity/webhooks/delivery/claim.ts';
import { MASTODON_HOST } from '../../channels/testing.ts';
import { answersFor, botTokenOf, DUB_HOST, keepSecret, REEL_ID, UNANSWERED } from './network.ts';
import { ask, files, instance, rows } from './rig.ts';

const CODE = 'CODE_one_time_authorization';
const CONNECTED = ['mastodon', 'x_com', 'tiktok', 'facebook', 'telegram'] as const;
type Network = (typeof CONNECTED)[number];

export interface Person {
  readonly name: string;
  readonly userId: string;
  readonly workspaceId: string;
  readonly cookie: string;
  readonly sessionHash: string;
  readonly who: { readonly userId: string; readonly requestId: string };
}

export interface Channel {
  readonly accountId: string;
  readonly credentialId: string;
}

export interface Party extends Person {
  readonly channels: Readonly<Record<Network, Channel>>;
  readonly webhook: { readonly endpointId: string; readonly url: string; readonly secret: string };
  readonly seed: { readonly seedId: string; readonly secret: string };
  readonly appSecret: string;
}

let people = 0;

export async function person(label: string): Promise<Person> {
  const name = `${label}${++people}`;
  answersFor(name);
  const userId = await createTestUser(db, name);
  const workspaceId = await provisionTestWorkspace(db, userId, name);
  const { cookie } = await loginAs(instance, name);
  const who = { userId, requestId: `request-${name}` };
  return { name, userId, workspaceId, cookie, who, sessionHash: 'ab'.repeat(32) };
}

async function call(
  { workspaceId, cookie }: Person,
  method: 'POST' | 'PUT',
  path: string,
  body?: object,
): Promise<Record<string, unknown>> {
  const url = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/${path}`;
  const response = await requestAs(instance, { cookie }, { method, url, body });
  const text = await response.text();
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${text}`);
  return text === '' ? {} : JSON.parse(text);
}

export function connectInput(who: Person, provider: string, instanceHost: string | null = null) {
  const { workspaceId, sessionHash } = who;
  const asked = { workspaceId, sessionHash, provider, instanceHost, who: who.who };
  return { ...asked, loginHint: null, mayRegister: true };
}

export async function begun(who: Person, provider: string, instanceHost: string | null = null) {
  const input = connectInput(who, provider, instanceHost);
  const started = await ask(who.name, 'channel.connect_start', input);
  if (started.kind !== 'started') throw new Error(JSON.stringify(started));
  const state = new URL(started.authorizationUrl).searchParams.get('state') ?? '';
  const { loginHint: _hint, mayRegister: _may, ...asked } = input;
  return { ...asked, params: { state, code: CODE } };
}

export async function offered(
  who: Person,
  provider: string,
  server: string = MASTODON_HOST,
): Promise<string> {
  const { workspaceId, name } = who;
  if (provider === 'telegram') {
    const chat = { workspaceId, provider, chat: '@news_chan', who: who.who };
    const answer = await ask(name, 'channel.connect_chat', chat);
    if (answer.kind !== 'offered') throw new Error(JSON.stringify(answer));
    return answer.offerId;
  }
  const host = provider === 'mastodon' ? server : null;
  const answer = await ask(name, 'channel.connect_finish', await begun(who, provider, host));
  if (answer.kind !== 'offered') throw new Error(JSON.stringify(answer));
  return answer.offerId;
}

export async function connected(who: Person, provider: string, server?: string): Promise<Channel> {
  const { workspaceId, name } = who;
  const offer = { workspaceId, offerId: await offered(who, provider, server), who: who.who };
  const answer = await ask(name, 'channel.connect_pick', { ...offer, accounts: 'all' });
  if (answer.kind !== 'connected') throw new Error(JSON.stringify(answer));
  const [accountId = ''] = answer.accountIds;
  const [credential] = await rows(
    sql<{ id: string }>`select id from account_credentials where social_account_id = ${accountId}`,
  );
  return { accountId, credentialId: credential?.id ?? '' };
}

export async function newWebhook(who: Person, url: string): Promise<Party['webhook']> {
  const { workspaceId, name } = who;
  const input = { workspaceId, url, events: ['post.approved' as const], description: null };
  const made = await ask(name, 'webhook.create', { ...input, who: who.who });
  if (made.kind !== 'secret') throw new Error(made.kind);
  const { endpointId, secret } = made;
  return { endpointId, url, secret: keepSecret(secret, name) };
}

export function shortenerOf(who: Person, apiKey: string | null) {
  const { workspaceId } = who;
  const address = { provider: 'dub' as const, baseUrl: `https://${DUB_HOST}`, domain: null };
  return { workspaceId, ...address, apiKey, replaces: null };
}

export async function storedShortener({ workspaceId }: Person) {
  const [row] = await rows(sql<{ id: string; updated_at: Date }>`
    select id, updated_at from link_shorteners where workspace_id = ${workspaceId}`);
  if (row === undefined) throw new Error('no shortener is stored');
  return { id: row.id, updatedAt: row.updated_at.toISOString() };
}

async function withApps(who: Person): Promise<string> {
  const { workspaceId, name } = who;
  const secret = keepSecret(`CANARY-x-secret-${name}`, name, 'api.x.com');
  const app = { workspaceId, provider: 'x_com', clientId: `x-client-${name}`, who: who.who };
  await ask(name, 'app.register', { ...app, clientSecret: secret });
  const bot = { workspaceId, provider: 'telegram', botToken: botTokenOf(name), who: who.who };
  await ask(name, 'app.check_bot_token', bot);
  await ask(name, 'app.save_bot_token', bot);
  return secret;
}

// A workspace with one of each thing the broker keeps a secret for.
export async function party(label: string): Promise<Party> {
  const who = await person(label);
  const { name, userId } = who;
  const appSecret = await withApps(who);
  const channels: Partial<Record<Network, Channel>> = {};
  for (const network of CONNECTED) channels[network] = await connected(who, network);
  const key = keepSecret(`dub_CANARY_${name}`, name, DUB_HOST);
  await ask(name, 'shortener.save', { ...shortenerOf(who, key), who: who.who });
  const webhook = await newWebhook(who, `https://hooks-${name}.example.org/in`);
  const seed = await ask(name, 'totp.start', { userId });
  keepSecret(seed.secret, name);
  return { ...who, channels: channels as Party['channels'], webhook, seed, appSecret };
}

export async function deliveryOf(who: Person, { endpointId }: Party['webhook']) {
  const { workspaceId } = who;
  const id = encodePublicId('webhookEndpoint', endpointId);
  await call(who, 'POST', `webhooks/${id}/test`);
  const [delivery] = await rows(sql<{ id: string }>`
    select id from webhook_deliveries where endpoint_id = ${endpointId} order by created_at desc`);
  const claimed = await claimDelivery(db, { workspaceId, id: delivery?.id ?? '' });
  if (claimed === null) throw new Error('the delivery was not claimed');
  return { workspaceId, deliveryId: claimed.deliveryId, attempt: claimed.attempt };
}

export interface Post {
  readonly destinationId: string;
  readonly attemptId: string;
}

export function draftOf(channel: Channel, text: string) {
  const doc = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
  const accountId = encodePublicId('socialAccount', channel.accountId);
  return { items: [{ doc }], destinations: [{ accountId, publishType: 'post' }] };
}

export function inTwoHours(expectedVersion: unknown) {
  const time = Temporal.Now.plainDateTimeISO('UTC').add({ hours: 2 });
  const scheduleLocal = time.toString({ smallestUnit: 'minute' });
  return { mode: 'instant', scheduleLocal, scheduleTz: 'UTC', expectedVersion };
}

// A scheduled post whose attempt the app holds, as when its time has come.
export async function duePost(who: Person, channel: Channel, text = 'Hi'): Promise<Post> {
  const draft = await call(who, 'POST', 'posts', draftOf(channel, text));
  await call(who, 'POST', `posts/${draft.id}/schedule`, inTwoHours(draft.version));
  const attemptId = randomUUID();
  const [post] = await rows(sql<{ id: string }>`
    update post_destinations
       set state = 'publishing', version = version + 1, claimed_attempt_id = ${attemptId},
           lease_until = now() + interval '10 minutes'
     where id = (select max(id::text)::uuid from post_destinations where social_account_id = ${channel.accountId})
     returning id`);
  if (post === undefined) throw new Error('the post has no destination');
  await rows(sql`
    insert into publish_attempts
      (workspace_id, id, destination_id, attempt_no, item_position, kind, worker_id, post_version)
    select workspace_id, ${attemptId}, id, 1, 0, 'publish', 'misuse', frozen_post_version
      from post_destinations where id = ${post.id}`);
  return { destinationId: post.id, attemptId };
}

export function runInput({ workspaceId }: Person, { destinationId, attemptId }: Post) {
  const ids = { workspaceId, destinationId, attemptId };
  return { ...ids, position: 0, afterRefresh: false, media: [] };
}

export async function sentPost(who: Person, channel: Channel, text?: string): Promise<Post> {
  const post = await duePost(who, channel, text);
  await ask(who.name, 'publish.run', runInput(who, post));
  return post;
}

// A reel whose send has no known result yet, so the network is asked about it.
export async function reelInDoubt(who: Party): Promise<Post> {
  const post = await sentPost(who, who.channels.facebook, UNANSWERED);
  const [part] = await rows(sql`
    update destination_sends set provider_state = ${JSON.stringify({ video: REEL_ID })}::jsonb
     where destination_id = ${post.destinationId} and state = 'open' returning state`);
  if (part === undefined) throw new Error('the send has a result');
  return post;
}

async function storedPicture({ workspaceId }: Person) {
  const bytes = randomBytes(16);
  const sha256 = createHash('sha256').update(bytes).digest();
  const key = randomBytes(32).toString('hex');
  await files.store.put(key, bytes, sha256);
  const [row] = await rows(sql<{ id: string }>`
    insert into media_assets (workspace_id, kind, state, storage_key, sha256, mime, bytes)
    values (${workspaceId}, 'image', 'ready', ${key}, ${sha256}, 'image/png', ${bytes.length})
    returning id`);
  const file = { assetId: row?.id ?? '', sha256: sha256.toString('hex'), mime: 'image/png' };
  return { ...file, bytes: bytes.length, aiGenerated: false };
}

// The records of a live video whose cover is due. Its post went to another network, which the broker doesn't look at.
export async function videoWithoutCover(who: Party): Promise<{ readonly destinationId: string }> {
  const { accountId } = await connected(who, 'youtube');
  const { destinationId } = await sentPost(who, who.channels.mastodon);
  const media = JSON.stringify([{ cover: await storedPicture(who) }]);
  await rows(sql`
    update destination_sends
       set social_account_id = ${accountId}, provider = 'youtube', publish_type = 'video',
           media = ${media}::jsonb
     where destination_id = ${destinationId}`);
  await rows(sql`
    insert into destination_covers (workspace_id, destination_id, send_id, sent_at, state)
    select workspace_id, destination_id, send_id, opened_at, 'waiting'
      from destination_sends where destination_id = ${destinationId}`);
  return { destinationId };
}

export async function expireToken(credentialId: string): Promise<void> {
  await rows(sql`
    update account_credentials set access_expires_at = now() where id = ${credentialId}`);
}

export async function disconnected(me: Person, channel: Channel, daysAgo = 0): Promise<Channel> {
  const { accountId } = channel;
  const { workspaceId, who } = me;
  await ask(me.name, 'channel.disconnect', { workspaceId, accountId, who });
  await rows(sql`
    update social_accounts set status_changed_at = now() - make_interval(days => ${daysAgo}::int)
     where id = ${accountId}`);
  return channel;
}

export function signedRequest(secret: string): string {
  const payload = { algorithm: 'HMAC-SHA256', user_id: '70' };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${createHmac('sha256', secret).update(body).digest('base64url')}.${body}`;
}
