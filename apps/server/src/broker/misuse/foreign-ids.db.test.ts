import { randomUUID } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BrokerActionName, BrokerInput } from '../../base/broker/actions.ts';
import { codeOfSecret } from '../../identity/auth/second-factor/testing.ts';
import { botTokenOf, sent } from './testing/network.ts';
import {
  begun,
  connectInput,
  deliveryOf,
  duePost,
  offered,
  type Party,
  type Person,
  type Post,
  party,
  person,
  runInput,
  shortenerOf,
  signedRequest,
  storedShortener,
} from './testing/party.ts';
import {
  appSecretOf,
  ask,
  expectNoSecret,
  forget,
  startMisuse,
  stopMisuse,
  stored,
} from './testing/rig.ts';

const NOT_FOUND = { kind: 'not_found' };
const FOREIGN_KEY = 'a key of this workspace';

interface World {
  readonly me: Party;
  readonly other: Party;
  // A workspace with nothing of its own, whose neighbours have apps.
  readonly bare: Person;
  readonly mine: Post;
  readonly theirs: Post;
}

interface Case<N extends BrokerActionName> {
  readonly what: string;
  readonly input: (world: World) => BrokerInput<N> | Promise<BrokerInput<N>>;
  readonly answer: object;
  // The caller's own one-time state is gone after a wrong try.
  readonly spendsOwn?: true;
}

// Or why the action can't name a thing of somebody else.
type Cases = { readonly [N in BrokerActionName]: readonly Case<N>[] | string };

let test: TestDatabase;
let world: World;

beforeAll(async () => {
  test = await startTestDatabase();
  await startMisuse(test);
  const [me, other, bare] = [await party('me'), await party('other'), await person('bare')];
  const mine = await duePost(me, me.channels.mastodon);
  world = { me, other, bare, mine, theirs: await duePost(other, other.channels.mastodon) };
});

afterAll(async () => {
  await stopMisuse();
  await test?.stop();
});

const theirHook = ({ me, other }: World) => ({
  workspaceId: me.workspaceId,
  endpointId: other.webhook.endpointId,
  who: me.who,
});
const theirChannel = ({ me, other }: World) => ({
  workspaceId: me.workspaceId,
  accountId: other.channels.mastodon.accountId,
});
const theirShortener = async ({ me, other }: World) => ({
  ...{ ...shortenerOf(me, null), who: me.who },
  replaces: await storedShortener(other),
});
const appOf = ({ workspaceId, who }: Person, provider: string) => ({ workspaceId, provider, who });

const foreignOffers = <N extends BrokerActionName>(
  answer: object,
  more: object = {},
): readonly Case<N>[] => [
  {
    what: 'an offer of another workspace',
    input: async ({ me, other }) =>
      ({
        ...{ workspaceId: me.workspaceId, who: me.who, ...more },
        offerId: await offered(other, 'tiktok'),
      }) as unknown as BrokerInput<N>,
    answer,
  },
  {
    what: 'an offer to another person',
    input: async ({ me, other }) =>
      ({
        ...{ workspaceId: me.workspaceId, who: other.who, ...more },
        offerId: await offered(me, 'tiktok'),
      }) as unknown as BrokerInput<N>,
    answer,
  },
];

const FOREIGN: Cases = {
  ping: 'names nothing',
  'webhook.create': 'names only the workspace it adds to',
  'webhook.change_url': [
    {
      what: 'a webhook of another workspace',
      input: (all) => ({ ...theirHook(all), url: 'https://mine.example.org/in' }),
      answer: NOT_FOUND,
    },
  ],
  'webhook.rotate': [
    { what: 'a webhook of another workspace', input: theirHook, answer: NOT_FOUND },
  ],
  'webhook.remove': [
    { what: 'a webhook of another workspace', input: theirHook, answer: NOT_FOUND },
  ],
  'webhook.deliver': [
    {
      what: 'a delivery of another workspace',
      input: async ({ me, other }) => ({
        ...(await deliveryOf(other, other.webhook)),
        workspaceId: me.workspaceId,
      }),
      answer: { kind: 'stale' },
    },
  ],
  'shortener.check': [
    {
      what: 'the shortener of another workspace',
      input: async (all) => {
        const { who: _who, ...asked } = await theirShortener(all);
        return asked;
      },
      answer: { result: 'changed' },
    },
  ],
  'shortener.save': [
    {
      what: 'the shortener of another workspace',
      input: theirShortener,
      answer: { result: 'changed' },
    },
  ],
  'shortener.remove': 'names only the workspace',
  'links.ensure': [
    {
      what: 'a post of another workspace',
      input: ({ me, theirs }) => ({
        workspaceId: me.workspaceId,
        destinationId: theirs.destinationId,
      }),
      answer: { left: 0 },
    },
  ],
  'links.clicks': 'names only the workspace',
  'workspace.tidy': 'names only the workspace',
  'channel.connect_start': [
    {
      what: 'a network only its neighbours have an app for',
      input: ({ bare }) => connectInput(bare, 'x_com'),
      answer: { kind: 'failed', code: 'app_config' },
    },
  ],
  'channel.connect_finish': [
    {
      what: 'a connect of another workspace',
      input: async ({ me, other }) => ({
        ...(await begun(other, 'x_com')),
        workspaceId: me.workspaceId,
        who: me.who,
      }),
      answer: { kind: 'failed', code: 'state_invalid' },
    },
    {
      what: 'a connect of another person',
      input: async ({ me, other }) => ({ ...(await begun(me, 'x_com')), who: other.who }),
      answer: { kind: 'failed', code: 'session_mismatch' },
      spendsOwn: true,
    },
    {
      what: 'a connect of another session',
      input: async ({ me }) => ({
        ...(await begun(me, 'x_com')),
        sessionHash: 'cd'.repeat(32),
      }),
      answer: { kind: 'failed', code: 'session_mismatch' },
      spendsOwn: true,
    },
    {
      what: 'a connect with the app of another network',
      input: async ({ me }) => ({ ...(await begun(me, 'x_com')), provider: 'tiktok' }),
      answer: { kind: 'failed', code: 'state_invalid' },
      spendsOwn: true,
    },
  ],
  'channel.connect_chat': [
    {
      what: 'a chat only the bot of a neighbour is in',
      input: ({ bare }) => ({ ...appOf(bare, 'telegram'), chat: '@news_chan' }),
      answer: { kind: 'failed', code: 'app_config' },
    },
  ],
  'channel.connect_candidates': foreignOffers(NOT_FOUND),
  'channel.connect_pick': foreignOffers(NOT_FOUND, { accounts: 'all' }),
  'channel.connect_discard': foreignOffers({ discarded: false }),
  'channel.disconnect': [
    {
      what: 'a channel of another workspace',
      input: (all) => ({ ...theirChannel(all), who: all.me.who }),
      answer: { result: 'not_found' },
    },
  ],
  'channel.end': [
    {
      what: 'a channel of another workspace',
      input: (all) => ({ ...theirChannel(all), correlationId: randomUUID() }),
      answer: { result: 'not_due' },
    },
  ],
  'channel.revoke': [
    {
      what: 'a channel of another workspace',
      input: theirChannel,
      answer: { result: 'skipped', flagged: 0 },
    },
  ],
  'channel.drop_data': [
    {
      what: 'a channel of another workspace',
      input: (all) => ({ ...theirChannel(all), what: 'all', correlationId: randomUUID() }),
      answer: { due: false, credentials: 0 },
    },
  ],
  'channel.live_options': [
    {
      what: 'a channel of another workspace',
      input: ({ me, other }) => ({
        workspaceId: me.workspaceId,
        accountId: other.channels.tiktok.accountId,
      }),
      answer: { kind: 'unreachable' },
    },
  ],
  'channel.capabilities': [
    {
      what: 'a channel of another workspace',
      input: theirChannel,
      answer: { result: 'skipped' },
    },
  ],
  'credential.refresh': [
    {
      what: 'a credential of another workspace',
      input: ({ me, other }) => ({
        workspaceId: me.workspaceId,
        credentialId: other.channels.x_com.credentialId,
        task: 'refresh',
      }),
      answer: { result: 'not_due', warning: 'none' },
    },
  ],
  'app.register': [
    {
      what: 'the client id of another workspace',
      input: ({ bare, other }) => ({
        ...appOf(bare, 'x_com'),
        ...{ clientId: `x-client-${other.name}`, clientSecret: FOREIGN_KEY },
      }),
      answer: { kind: 'client_id_taken' },
    },
  ],
  'app.replace_secret': [
    {
      what: 'the app of a neighbour',
      input: ({ bare }) => ({ ...appOf(bare, 'x_com'), clientSecret: FOREIGN_KEY }),
      answer: NOT_FOUND,
    },
  ],
  'app.check_bot_token': 'opens nothing that is stored',
  'app.save_bot_token': [
    {
      what: 'a bot token another workspace checked',
      input: async ({ bare, other }) => {
        const botToken = botTokenOf(other.name);
        await ask(other.name, 'app.check_bot_token', { ...appOf(other, 'telegram'), botToken });
        return { ...appOf(bare, 'telegram'), botToken };
      },
      answer: { kind: 'not_checked' },
    },
  ],
  'app.disable': [
    {
      what: 'the app of a neighbour',
      input: ({ bare }) => appOf(bare, 'x_com'),
      answer: NOT_FOUND,
    },
  ],
  'meta.verify': [
    {
      what: 'a request signed with the secret of another app',
      input: () => ({ provider: 'facebook', signedRequest: signedRequest(appSecretOf('tiktok')) }),
      answer: { kind: 'invalid' },
    },
  ],
  'meta.apply': [
    {
      what: 'a person whose channel is in another workspace',
      input: ({ bare }) => ({
        ...{ workspaceId: bare.workspaceId, requestId: randomUUID() },
        ...{ provider: 'facebook', kind: 'deletion', subjectId: '70' },
      }),
      answer: { changed: 0 },
    },
  ],
  'analytics.post': [
    {
      what: 'a channel and a post of another workspace',
      input: (all) => ({
        ...theirChannel(all),
        destinationIds: [all.theirs.destinationId],
      }),
      answer: { kind: 'skipped' },
    },
    {
      what: 'a post of another workspace',
      input: ({ me, theirs }) => ({
        workspaceId: me.workspaceId,
        accountId: me.channels.mastodon.accountId,
        destinationIds: [theirs.destinationId],
      }),
      answer: { kind: 'skipped' },
    },
    {
      what: 'a post of another channel',
      input: ({ me, mine }) => ({
        workspaceId: me.workspaceId,
        accountId: me.channels.x_com.accountId,
        destinationIds: [mine.destinationId],
      }),
      answer: { kind: 'skipped' },
    },
  ],
  'analytics.account': [
    {
      what: 'a channel of another workspace',
      input: theirChannel,
      answer: { kind: 'skipped' },
    },
  ],
  'publish.run': [
    {
      what: 'a post of another workspace',
      input: ({ me, theirs }) => runInput(me, theirs),
      answer: { kind: 'refused', reason: 'fenced' },
    },
    {
      what: 'the attempt of another post',
      input: ({ me, mine, theirs }) => runInput(me, { ...mine, attemptId: theirs.attemptId }),
      answer: { kind: 'refused', reason: 'fenced' },
    },
  ],
  'publish.check': [
    {
      what: 'a post of another workspace',
      input: ({ me, theirs }) => ({
        ...{ workspaceId: me.workspaceId, destinationId: theirs.destinationId },
        ...{ position: 0, poll: true },
      }),
      answer: { kind: 'settled' },
    },
  ],
  'totp.start': 'names only the person it is for',
  'totp.check': [
    {
      what: 'the authenticator of another person',
      input: ({ me, other: { seed } }) => ({
        ...{ userId: me.userId, seedId: seed.seedId },
        code: codeOfSecret(seed.secret, Temporal.Now.instant()),
      }),
      answer: { step: null },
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
    const { input, answer, spendsOwn } = caseOf(tried.name, tried.at);
    const owners = spendsOwn ? [world.other] : [world.me, world.other];
    const asked = await input(world);
    const before = await everything(owners);
    forget();

    const answered = await ask(world.me.name, tried.name, asked);

    expect(sent).toEqual([]);
    expectNoSecret(tried.name);
    expect(await everything(owners)).toEqual(before);
    expect(answered).toMatchObject(answer);
  });
});
