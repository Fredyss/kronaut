import { randomUUID } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BrokerActionName, BrokerInput } from '../../base/broker/actions.ts';
import { codeOfSecret } from '../../identity/auth/second-factor/testing.ts';
import { answersFor, botTokenOf, keepSecret, REMOTE_ID, secrets } from './testing/network.ts';
import {
  begun,
  connectInput,
  deliveryOf,
  disconnected,
  duePost,
  expireToken,
  offered,
  type Party,
  type Post,
  party,
  reelInDoubt,
  runInput,
  shortenerOf,
  signedRequest,
  storedShortener,
  videoWithoutCover,
} from './testing/party.ts';
import {
  answers,
  appSecretOf,
  ask,
  closedLongAgo,
  expectNoSecret,
  expectSecretsAtHome,
  forget,
  rows,
  startMisuse,
  stopMisuse,
} from './testing/rig.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startMisuse(test);
});

afterAll(async () => {
  await stopMisuse();
  await test?.stop();
});

interface Step<N extends BrokerActionName> {
  // Whether the action sends a stored secret to its own network, which then repeats it.
  readonly sends?: true;
  readonly input: (me: Party, post: Post) => BrokerInput<N> | Promise<BrokerInput<N>>;
  readonly answer: object;
}

type Steps = { readonly [N in BrokerActionName]: Step<N> };

const channelOf = (me: Party, network: keyof Party['channels']) => ({
  workspaceId: me.workspaceId,
  accountId: me.channels[network].accountId,
});
const hookOf = ({ workspaceId, webhook: { endpointId }, who }: Party) => ({
  workspaceId,
  endpointId,
  who,
});
const appOf = ({ workspaceId, who }: Party, provider: string) => ({ workspaceId, provider, who });
const offerOf = async (me: Party) => ({
  workspaceId: me.workspaceId,
  offerId: await offered(me, 'tiktok'),
  who: me.who,
});

// In the order they run: what ends a channel, an app or a webhook comes last.
const STEPS: Steps = {
  ping: { input: () => ({}), answer: { version: expect.any(String) } },
  'webhook.create': {
    input: ({ workspaceId, who }) => ({
      ...{ workspaceId, who, events: ['post.approved'], description: null },
      url: 'https://second.example.org/in',
    }),
    answer: { kind: 'secret' },
  },
  'webhook.deliver': {
    input: (me) => deliveryOf(me, me.webhook),
    answer: { kind: 'failed', status: 400 },
  },
  'webhook.rotate': { input: hookOf, answer: { kind: 'secret' } },
  'workspace.tidy': {
    input: async ({ workspaceId }) => {
      await rows(sql`
        update webhook_endpoints set previous_secret_expires_at = now()
         where workspace_id = ${workspaceId} and previous_secret_expires_at is not null`);
      return { workspaceId };
    },
    answer: { webhookSecrets: 1 },
  },
  'webhook.change_url': {
    input: (me) => ({ ...hookOf(me), url: 'https://moved.example.org/in' }),
    answer: { kind: 'secret' },
  },
  'shortener.check': {
    sends: true,
    input: async (me) => ({ ...shortenerOf(me, null), replaces: await storedShortener(me) }),
    answer: { result: 'ok' },
  },
  'shortener.save': {
    input: async (me) => ({
      ...{ ...shortenerOf(me, null), replaces: await storedShortener(me), who: me.who },
      domain: 'go.example.org',
    }),
    answer: { result: 'saved' },
  },
  'links.ensure': {
    sends: true,
    input: ({ workspaceId }, { destinationId }) => ({ workspaceId, destinationId }),
    answer: { left: 0 },
  },
  'totp.start': { input: ({ userId }) => ({ userId }), answer: { secret: expect.any(String) } },
  'totp.check': {
    input: ({ userId, seed }) => ({
      ...{ userId, seedId: seed.seedId },
      code: codeOfSecret(seed.secret, Temporal.Now.instant()),
    }),
    answer: { step: expect.any(Number) },
  },
  'channel.connect_start': {
    input: (me) => connectInput(me, 'x_com'),
    answer: { kind: 'started' },
  },
  'channel.connect_finish': {
    sends: true,
    input: (me) => begun(me, 'x_com'),
    answer: { kind: 'offered' },
  },
  'channel.connect_chat': {
    sends: true,
    input: ({ workspaceId, who }) => ({
      ...{ workspaceId, who },
      ...{ provider: 'telegram', chat: '@news_chan' },
    }),
    answer: { kind: 'offered' },
  },
  'channel.connect_candidates': { input: offerOf, answer: { kind: 'candidates' } },
  'channel.connect_pick': {
    input: async (me) => ({ ...(await offerOf(me)), accounts: 'all' }),
    answer: { kind: 'connected' },
  },
  'channel.connect_discard': { input: offerOf, answer: { discarded: true } },
  'channel.live_options': {
    sends: true,
    input: (me) => channelOf(me, 'tiktok'),
    answer: { kind: 'options' },
  },
  'channel.capabilities': {
    input: (me) => channelOf(me, 'mastodon'),
    answer: { result: 'updated' },
  },
  'credential.refresh': {
    sends: true,
    input: async ({ workspaceId, channels }) => {
      const { credentialId } = channels.x_com;
      await expireToken(credentialId);
      return { workspaceId, credentialId, task: 'refresh' };
    },
    answer: { result: 'refreshed' },
  },
  'publish.run': { sends: true, input: runInput, answer: { kind: 'settled' } },
  'publish.check': {
    sends: true,
    input: async (me) => {
      const { destinationId } = await reelInDoubt(me);
      return { workspaceId: me.workspaceId, destinationId, position: 0, poll: true };
    },
    answer: { kind: 'unclear', message: expect.any(String) },
  },
  'links.clicks': {
    sends: true,
    input: async ({ workspaceId }, { destinationId }) => {
      await rows(sql`
        update post_destinations
           set state = 'published', version = version + 1, resolution = 'api', published_at = now(),
               lease_until = null, claimed_attempt_id = null, remote_id = ${REMOTE_ID}
         where id = ${destinationId}`);
      return { workspaceId };
    },
    answer: { read: 1 },
  },
  'publish.cover': {
    sends: true,
    input: async (me) => ({ workspaceId: me.workspaceId, ...(await videoWithoutCover(me)) }),
    answer: { kind: 'done' },
  },
  'analytics.post': {
    sends: true,
    input: (me, { destinationId }) => ({
      ...channelOf(me, 'mastodon'),
      destinationIds: [destinationId],
    }),
    answer: { kind: 'read', posts: [{ read: { kind: 'metrics' } }] },
  },
  'analytics.account': {
    sends: true,
    input: (me) => channelOf(me, 'mastodon'),
    answer: { kind: 'read' },
  },
  'meta.verify': {
    input: () => ({
      provider: 'facebook',
      signedRequest: signedRequest(appSecretOf('facebook')),
    }),
    answer: { kind: 'valid', subjectId: '70' },
  },
  'meta.apply': {
    input: ({ workspaceId }) => ({
      ...{ workspaceId, requestId: randomUUID() },
      ...{ provider: 'facebook', kind: 'deauthorize', subjectId: '70' },
    }),
    answer: { changed: 1 },
  },
  'meta.empty_channel': {
    input: (me) => ({ ...channelOf(me, 'facebook'), requestId: randomUUID() }),
    answer: { changed: 1 },
  },
  'channel.disconnect': {
    input: (me) => ({ ...channelOf(me, 'telegram'), who: me.who }),
    answer: { result: 'disconnected' },
  },
  'channel.revoke': {
    sends: true,
    input: async (me) => {
      await disconnected(me, me.channels.x_com);
      return channelOf(me, 'x_com');
    },
    answer: { result: 'refused' },
  },
  'channel.drop_data': {
    input: async (me) => {
      await disconnected(me, me.channels.tiktok, 60);
      return { ...channelOf(me, 'tiktok'), what: 'credentials', correlationId: randomUUID() };
    },
    answer: { due: true, credentials: 1 },
  },
  'app.check_bot_token': {
    sends: true,
    input: (me) => ({ ...appOf(me, 'telegram'), botToken: botTokenOf(me.name) }),
    answer: { result: 'checked' },
  },
  'app.save_bot_token': {
    input: (me) => ({ ...appOf(me, 'telegram'), botToken: botTokenOf(me.name) }),
    answer: { kind: 'saved' },
  },
  'app.replace_secret': {
    input: (me) => ({ ...appOf(me, 'x_com'), clientSecret: me.appSecret }),
    answer: { kind: 'saved' },
  },
  'app.disable': { input: (me) => appOf(me, 'x_com'), answer: { kind: 'disabled' } },
  'app.register': {
    input: (me) => ({
      ...{ ...appOf(me, 'x_com'), clientId: `x-client-${me.name}` },
      clientSecret: me.appSecret,
    }),
    answer: { kind: 'saved' },
  },
  'webhook.remove': { input: hookOf, answer: { kind: 'removed' } },
  'shortener.remove': {
    input: ({ workspaceId, who }) => ({ workspaceId, who }),
    answer: { result: 'removed' },
  },
  'channel.end': {
    input: async (me) => {
      await closedLongAgo(me.workspaceId);
      return { ...channelOf(me, 'mastodon'), correlationId: randomUUID() };
    },
    answer: { result: 'ended' },
  },
};

const MADE_FOR_A_PERSON: ReadonlySet<BrokerActionName> = new Set([
  'webhook.create',
  'webhook.rotate',
  'webhook.change_url',
  'totp.start',
]);

function madeSecret(name: BrokerActionName, answer: object, owner: string): string[] {
  if (!MADE_FOR_A_PERSON.has(name)) return [];
  const { secret } = answer as { readonly secret: string };
  expect(
    secrets.map(({ text }) => text),
    `${name} shows a secret again`,
  ).not.toContain(secret);
  expect(answers.join('\n').split(secret)).toHaveLength(2);
  return [keepSecret(secret, owner)];
}

async function step<N extends BrokerActionName>(name: N, me: Party, post: Post): Promise<void> {
  const { input, answer: expected, sends }: Step<N> = STEPS[name];
  answersFor(me.name);
  const asked = await input(me, post);
  forget();
  const answer = await ask(me.name, name, asked);
  expect(answer, name).toMatchObject(expected);
  expectNoSecret(name, madeSecret(name, answer, me.name));
  const used = expectSecretsAtHome(name, me.name);
  expect(used.length > 0, `${name} sends a stored secret`).toBe(sends === true);
}

describe('every action of the broker, asked by the app for its own things', () => {
  it('shows no stored secret in an answer or a log, though the networks repeat them (SEC-08)', async () => {
    const me = await party('own');
    const accountId = me.channels.mastodon.accountId;
    await rows(sql`update social_accounts set shorten_links = true where id = ${accountId}`);
    const post = await duePost(me, me.channels.mastodon, 'Read https://blog.example.org/a');
    for (const name of Object.keys(STEPS) as BrokerActionName[]) await step(name, me, post);
  });
});
