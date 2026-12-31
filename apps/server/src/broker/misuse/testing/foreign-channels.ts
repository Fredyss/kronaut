import { randomUUID } from 'node:crypto';
import type { BrokerActionName, BrokerInput } from '../../../base/broker/actions.ts';
import { appOf, byBoth, type Case, type Cases, channelOf, NOT_FOUND } from './foreign.ts';
import { begun, connectInput, disconnected, expireToken, offered } from './party.ts';
import { closedLongAgo } from './rig.ts';

type ChannelAction = Extract<BrokerActionName, `channel.${string}` | `credential.${string}`>;

const foreignOffers = <N extends BrokerActionName>(
  answer: object,
  ownAnswer: object,
  more: object = {},
): readonly Case<N>[] => [
  {
    what: 'an offer of another workspace',
    asks: async ({ me, other }) => {
      const offerId = await offered(other, 'tiktok');
      return byBoth(
        me,
        other,
        ({ workspaceId }) =>
          ({ ...{ workspaceId, who: other.who, offerId }, ...more }) as unknown as BrokerInput<N>,
      );
    },
    ...{ answer, ownAnswer },
  },
  {
    what: 'an offer to another person',
    asks: async ({ me, other }) => {
      const { workspaceId } = me;
      const offerId = await offered(me, 'tiktok');
      return byBoth(
        other,
        me,
        ({ who }) => ({ ...{ workspaceId, who, offerId }, ...more }) as unknown as BrokerInput<N>,
      );
    },
    ...{ answer, ownAnswer },
    owner: 'me',
  },
];

export const FOREIGN_CHANNELS: Cases<ChannelAction> = {
  'channel.connect_start': [
    {
      what: 'a network only its neighbours have an app for',
      asks: ({ bare, other }) => byBoth(bare, other, (who) => connectInput(who, 'x_com')),
      answer: { kind: 'failed', code: 'app_config' },
      ownAnswer: { kind: 'started' },
    },
  ],
  'channel.connect_finish': [
    {
      what: 'a connect of another workspace',
      asks: async ({ me, other }) => {
        const finish = await begun(other, 'x_com');
        return byBoth(me, other, ({ workspaceId, who }) => ({ ...finish, workspaceId, who }));
      },
      answer: { kind: 'failed', code: 'state_invalid' },
      ownAnswer: { kind: 'offered' },
    },
    {
      what: 'a connect of another person',
      asks: async ({ me, other }) => ({
        foreign: { ...(await begun(me, 'x_com')), who: other.who },
        own: await begun(me, 'x_com'),
      }),
      answer: { kind: 'failed', code: 'session_mismatch' },
      ownAnswer: { kind: 'offered' },
      ...{ owner: 'me', spendsOwn: true },
    },
    {
      what: 'a connect of another session',
      asks: async ({ me }) => ({
        foreign: { ...(await begun(me, 'x_com')), sessionHash: 'cd'.repeat(32) },
        own: await begun(me, 'x_com'),
      }),
      answer: { kind: 'failed', code: 'session_mismatch' },
      ownAnswer: { kind: 'offered' },
      ...{ owner: 'me', spendsOwn: true },
    },
    {
      what: 'a connect with the app of another network',
      asks: async ({ me }) => ({
        foreign: { ...(await begun(me, 'x_com')), provider: 'tiktok' },
        own: await begun(me, 'x_com'),
      }),
      answer: { kind: 'failed', code: 'state_invalid' },
      ownAnswer: { kind: 'offered' },
      ...{ owner: 'me', spendsOwn: true },
    },
  ],
  'channel.connect_chat': [
    {
      what: 'a chat only the bot of a neighbour is in',
      asks: ({ bare, other }) =>
        byBoth(bare, other, (who) => ({ ...appOf(who, 'telegram'), chat: '@news_chan' })),
      answer: { kind: 'failed', code: 'app_config' },
      ownAnswer: { kind: 'offered' },
    },
  ],
  'channel.connect_candidates': foreignOffers(NOT_FOUND, { kind: 'candidates' }),
  'channel.connect_pick': foreignOffers(NOT_FOUND, { kind: 'connected' }, { accounts: 'all' }),
  'channel.connect_discard': foreignOffers({ discarded: false }, { discarded: true }),
  'channel.disconnect': [
    {
      what: 'a channel of another workspace',
      asks: ({ me, other }) =>
        byBoth(me, other, (who) => ({ ...channelOf(who, other.channels.mastodon), who: who.who })),
      answer: { result: 'not_found' },
      ownAnswer: { result: 'disconnected' },
    },
  ],
  'channel.end': [
    {
      what: 'a channel of another workspace',
      asks: async ({ me, other }) => {
        for (const { workspaceId } of [me, other]) await closedLongAgo(workspaceId);
        const correlationId = randomUUID();
        return byBoth(me, other, (who) => ({
          ...channelOf(who, other.channels.mastodon),
          correlationId,
        }));
      },
      answer: { result: 'already' },
      ownAnswer: { result: 'ended' },
    },
  ],
  'channel.revoke': [
    {
      what: 'a channel of another workspace',
      asks: async ({ me, other }) => {
        const channel = await disconnected(other, other.channels.x_com);
        return byBoth(me, other, (who) => channelOf(who, channel));
      },
      answer: { result: 'skipped', flagged: 0 },
      ownAnswer: { result: 'refused' },
    },
  ],
  'channel.drop_data': [
    {
      what: 'a channel of another workspace',
      asks: async ({ me, other }) => {
        const channel = await disconnected(other, other.channels.x_com, 60);
        return byBoth(me, other, (who) => ({
          ...channelOf(who, channel),
          ...{ what: 'credentials' as const, correlationId: randomUUID() },
        }));
      },
      answer: { due: false, credentials: 0 },
      ownAnswer: { due: true, credentials: 1 },
    },
  ],
  'channel.live_options': [
    {
      what: 'a channel of another workspace',
      asks: ({ me, other }) => byBoth(me, other, (who) => channelOf(who, other.channels.tiktok)),
      answer: { kind: 'unreachable' },
      ownAnswer: { kind: 'options' },
    },
  ],
  'channel.capabilities': [
    {
      what: 'a channel of another workspace',
      asks: ({ me, other }) => byBoth(me, other, (who) => channelOf(who, other.channels.mastodon)),
      answer: { result: 'skipped' },
      ownAnswer: { result: 'updated' },
    },
  ],
  'credential.refresh': [
    {
      what: 'a credential of another workspace',
      asks: async ({ me, other }) => {
        const { credentialId } = other.channels.x_com;
        await expireToken(credentialId);
        return byBoth(me, other, ({ workspaceId }) => ({
          ...{ workspaceId, credentialId },
          task: 'refresh' as const,
        }));
      },
      answer: { result: 'not_due', warning: 'none' },
      ownAnswer: { result: 'refreshed' },
    },
  ],
};
