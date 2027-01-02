import { randomUUID } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { BrokerActionName } from '../../base/broker/actions.ts';
import { codeOfSecret } from '../../identity/auth/second-factor/testing.ts';
import {
  appOf,
  byBoth,
  type Case,
  type Cases,
  channelOf,
  NOT_FOUND,
  type World,
} from './testing/foreign.ts';
import { FOREIGN_CHANNELS } from './testing/foreign-channels.ts';
import { botTokenOf, OTHER_SERVER, sent } from './testing/network.ts';
import {
  connected,
  deliveryOf,
  duePost,
  type Party,
  type Person,
  party,
  person,
  reelInDoubt,
  runInput,
  sentPost,
  shortenerOf,
  signedRequest,
  storedShortener,
  videoWithoutCover,
} from './testing/party.ts';
import {
  appSecretOf,
  ask,
  expectNoSecret,
  forget,
  rows,
  startMisuse,
  stopMisuse,
  stored,
} from './testing/rig.ts';

const FENCED = { kind: 'refused', reason: 'fenced' };
const FOREIGN_KEY = 'a key of this workspace';

let test: TestDatabase;
let world: World;

beforeAll(async () => {
  test = await startTestDatabase();
  await startMisuse(test);
});

beforeEach(async () => {
  world = { me: await party('me'), other: await party('other'), bare: await person('bare') };
});

afterAll(async () => {
  await stopMisuse();
  await test?.stop();
});

const hookOf = ({ workspaceId, who }: Person, { webhook: { endpointId } }: Party) => ({
  ...{ workspaceId, endpointId, who },
});

const FOREIGN: Cases = {
  ping: 'names nothing',
  'webhook.create': 'names only the workspace it adds to',
  'webhook.change_url': [
    {
      what: 'a webhook of another workspace',
      asks: ({ me, other }) =>
        byBoth(me, other, (who) => ({ ...hookOf(who, other), url: 'https://mine.example.org/in' })),
      answer: NOT_FOUND,
      ownAnswer: { kind: 'secret' },
    },
  ],
  'webhook.rotate': [
    {
      what: 'a webhook of another workspace',
      asks: ({ me, other }) => byBoth(me, other, (who) => hookOf(who, other)),
      answer: NOT_FOUND,
      ownAnswer: { kind: 'secret' },
    },
  ],
  'webhook.remove': [
    {
      what: 'a webhook of another workspace',
      asks: ({ me, other }) => byBoth(me, other, (who) => hookOf(who, other)),
      answer: NOT_FOUND,
      ownAnswer: { kind: 'removed' },
    },
  ],
  'webhook.deliver': [
    {
      what: 'a delivery of another workspace',
      asks: async ({ me, other }) => {
        const delivery = await deliveryOf(other, other.webhook);
        return byBoth(me, other, ({ workspaceId }) => ({ ...delivery, workspaceId }));
      },
      answer: { kind: 'stale' },
      ownAnswer: { kind: 'failed', status: 400 },
    },
  ],
  'shortener.check': [
    {
      what: 'the shortener of another workspace',
      asks: async ({ me, other }) => {
        const replaces = await storedShortener(other);
        return byBoth(me, other, (who) => ({ ...shortenerOf(who, null), replaces }));
      },
      answer: { result: 'changed' },
      ownAnswer: { result: 'ok' },
    },
  ],
  'shortener.save': [
    {
      what: 'the shortener of another workspace',
      asks: async ({ me, other }) => {
        const replaces = await storedShortener(other);
        return byBoth(me, other, (who) => ({
          ...{ ...shortenerOf(who, null), who: who.who },
          replaces,
        }));
      },
      answer: { result: 'changed' },
      ownAnswer: { result: 'saved' },
    },
  ],
  'shortener.remove': 'names only the workspace',
  'links.ensure': [
    {
      what: 'a post of another workspace',
      asks: async ({ me, other }) => {
        const { accountId } = other.channels.mastodon;
        await rows(sql`update social_accounts set shorten_links = true where id = ${accountId}`);
        const text = 'Read https://blog.example.org/a';
        const { destinationId } = await duePost(other, other.channels.mastodon, text);
        return byBoth(me, other, ({ workspaceId }) => ({ workspaceId, destinationId }));
      },
      answer: { left: 0 },
      ownAnswer: { left: 0 },
    },
  ],
  'links.clicks': 'names only the workspace',
  'workspace.tidy': 'names only the workspace',
  ...FOREIGN_CHANNELS,
  'app.register': [
    {
      what: 'the client id of another workspace',
      asks: ({ bare, other }) =>
        byBoth(bare, other, (who) => ({
          ...appOf(who, 'x_com'),
          ...{ clientId: `x-client-${other.name}`, clientSecret: FOREIGN_KEY },
        })),
      answer: { kind: 'client_id_taken' },
      ownAnswer: { kind: 'exists' },
    },
  ],
  'app.replace_secret': [
    {
      what: 'the app of a neighbour',
      asks: ({ bare, other }) =>
        byBoth(bare, other, (who) => ({ ...appOf(who, 'x_com'), clientSecret: FOREIGN_KEY })),
      answer: NOT_FOUND,
      ownAnswer: { kind: 'saved' },
    },
  ],
  'app.check_bot_token': 'opens nothing that is stored',
  'app.save_bot_token': [
    {
      what: 'a bot token another workspace checked',
      asks: async ({ bare, other }) => {
        const botToken = botTokenOf(other.name);
        await ask(other.name, 'app.check_bot_token', { ...appOf(other, 'telegram'), botToken });
        return byBoth(bare, other, (who) => ({
          ...appOf(who, 'telegram'),
          ...{ who: other.who, botToken },
        }));
      },
      answer: { kind: 'not_checked' },
      ownAnswer: { kind: 'saved' },
    },
  ],
  'app.disable': [
    {
      what: 'the app of a neighbour',
      asks: ({ bare, other }) => byBoth(bare, other, (who) => appOf(who, 'x_com')),
      answer: NOT_FOUND,
      ownAnswer: { kind: 'disabled' },
    },
  ],
  'meta.verify': [
    {
      what: 'a request signed with the secret of another app',
      asks: () => ({
        foreign: { provider: 'facebook', signedRequest: signedRequest(appSecretOf('tiktok')) },
        own: { provider: 'facebook', signedRequest: signedRequest(appSecretOf('facebook')) },
      }),
      answer: { kind: 'invalid' },
      ownAnswer: { kind: 'valid' },
    },
  ],
  'meta.apply': [
    {
      what: 'a person whose channel is in another workspace',
      asks: ({ bare, other }) =>
        byBoth(bare, other, ({ workspaceId }) => ({
          ...{ workspaceId, requestId: randomUUID() },
          ...{ provider: 'facebook', kind: 'deletion' as const, subjectId: '70' },
        })),
      answer: { changed: 0 },
      ownAnswer: { changed: 1 },
    },
  ],
  'meta.empty_channel': [
    {
      what: 'a channel of another workspace',
      asks: ({ me, other }) =>
        byBoth(me, other, (who) => ({
          ...channelOf(who, other.channels.facebook),
          requestId: randomUUID(),
        })),
      answer: { changed: 0 },
      ownAnswer: { changed: 1 },
    },
  ],
  'analytics.post': [
    {
      what: 'a channel and a post of another workspace',
      asks: async ({ me, other }) => {
        const { destinationId } = await sentPost(other, other.channels.mastodon);
        return byBoth(me, other, (who) => ({
          ...channelOf(who, other.channels.mastodon),
          destinationIds: [destinationId],
        }));
      },
      answer: { kind: 'skipped' },
      ownAnswer: { kind: 'read' },
    },
    {
      what: 'a post of another workspace',
      asks: async ({ me, other }) => {
        const { destinationId } = await sentPost(other, other.channels.mastodon);
        return byBoth(me, other, (who) => ({
          ...channelOf(who, (who === me ? me : other).channels.mastodon),
          destinationIds: [destinationId],
        }));
      },
      answer: { kind: 'skipped' },
      ownAnswer: { kind: 'read' },
    },
    {
      what: 'a post of another channel',
      asks: async ({ me }) => {
        const second = await connected(me, 'mastodon', OTHER_SERVER);
        const { destinationId } = await sentPost(me, me.channels.mastodon);
        const destinationIds = [destinationId];
        return {
          foreign: { ...channelOf(me, second), destinationIds },
          own: { ...channelOf(me, me.channels.mastodon), destinationIds },
        };
      },
      answer: { kind: 'skipped' },
      ownAnswer: { kind: 'read' },
      owner: 'me',
    },
  ],
  'analytics.account': [
    {
      what: 'a channel of another workspace',
      asks: ({ me, other }) => byBoth(me, other, (who) => channelOf(who, other.channels.mastodon)),
      answer: { kind: 'skipped' },
      ownAnswer: { kind: 'read' },
    },
  ],
  'publish.run': [
    {
      what: 'a post of another workspace',
      asks: async ({ me, other }) => {
        const post = await duePost(other, other.channels.mastodon);
        return byBoth(me, other, (who) => runInput(who, post));
      },
      answer: FENCED,
      ownAnswer: { kind: 'settled' },
    },
    {
      what: 'the attempt of another post',
      asks: async ({ me, other }) => {
        const mine = await duePost(me, me.channels.mastodon);
        const { attemptId } = await duePost(other, other.channels.mastodon);
        return { foreign: runInput(me, { ...mine, attemptId }), own: runInput(me, mine) };
      },
      answer: FENCED,
      ownAnswer: { kind: 'settled' },
      owner: 'me',
    },
  ],
  'publish.check': [
    {
      what: 'a post of another workspace',
      asks: async ({ me, other }) => {
        const { destinationId } = await reelInDoubt(other);
        return byBoth(me, other, ({ workspaceId }) => ({
          ...{ workspaceId, destinationId },
          ...{ position: 0, poll: true },
        }));
      },
      answer: { kind: 'settled' },
      ownAnswer: { kind: 'unclear', message: expect.any(String) },
    },
  ],
  'publish.cover': [
    {
      what: 'a video of another workspace',
      asks: async ({ me, other }) => {
        const { destinationId } = await videoWithoutCover(other);
        return byBoth(me, other, ({ workspaceId }) => ({ workspaceId, destinationId }));
      },
      answer: { kind: 'done' },
      ownAnswer: { kind: 'done' },
    },
  ],
  'totp.start': 'names only the person it is for',
  'totp.check': [
    {
      what: 'the authenticator of another person',
      asks: ({ me, other }) => {
        const code = codeOfSecret(other.seed.secret, Temporal.Now.instant());
        return byBoth(me, other, ({ userId }) => ({ userId, seedId: other.seed.seedId, code }));
      },
      answer: { step: null },
      ownAnswer: { step: expect.any(Number) },
    },
  ],
};

const ACTIONS = Object.keys(FOREIGN) as BrokerActionName[];
const REFUSED = ACTIONS.flatMap((name) => {
  const cases = FOREIGN[name];
  return typeof cases === 'string' ? [] : cases.map(({ what }, at) => ({ name, what, at }));
});

function caseOf<N extends BrokerActionName>(name: N, at: number): Case<N> {
  const found = (FOREIGN[name] as readonly Case<N>[])[at];
  if (found === undefined) throw new Error(`no case ${at} for ${name}`);
  return found;
}

const everything = async (owners: readonly Party[]) =>
  await Promise.all(owners.map(({ workspaceId, userId }) => stored(workspaceId, userId)));

describe('things of somebody else, named by a misbehaving app', () => {
  it.each(REFUSED)('$name uses no secret and changes nothing for $what', async (tried) => {
    const { asks, answer, ownAnswer, owner, spendsOwn } = caseOf(tried.name, tried.at);
    const { me, other } = world;
    const owners = spendsOwn ? [other] : [me, other];
    const { foreign, own } = await asks(world);
    const before = await everything(owners);
    forget();

    const answered = await ask(me.name, tried.name, foreign);

    expect(sent).toEqual([]);
    expectNoSecret(tried.name);
    expect(await everything(owners)).toEqual(before);
    expect(answered).toMatchObject(answer);

    const ownAnswered = await ask((owner === 'me' ? me : other).name, tried.name, own);
    expect(ownAnswered).toMatchObject(ownAnswer);
    expect([ownAnswered, sent.length], 'its owner gets no more').not.toEqual([answered, 0]);
  });
});
