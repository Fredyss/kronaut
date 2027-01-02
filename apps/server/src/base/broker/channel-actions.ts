import { MAX_CONNECT_ACCOUNTS } from '@kronaut/core';
import * as z from 'zod';
import { action, DEADLINE_MS, Id, NETWORK_DEADLINE_MS, NotFound, Who } from './spec.ts';

const CONNECT_DEADLINE_MS = 90_000;
// How long a person has to come back from the network. A signing key a connect may still need is kept as long.
export const CONNECT_TTL_SECONDS = 600;
export const MAX_CONNECT_CANDIDATES = 500;
const PARAMS_MAX = 64;

const Provider = z.string().regex(/^[a-z0-9_]{2,32}$/);
const Sha256 = z.string().regex(/^[0-9a-f]{64}$/);
const OfferId = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const Code = z.string().regex(/^[A-Za-z0-9_.:-]{1,64}$/);
const RemoteId = z.string().min(1).max(256);
const Channel = z.strictObject({ workspaceId: Id, accountId: Id });
const Offer = z.strictObject({ workspaceId: Id, offerId: OfferId, who: Who });
const Offered = z.strictObject({ kind: z.literal('offered'), offerId: OfferId });
const Option = z.strictObject({ value: z.string(), label: z.string() });

const CONNECT_FAILURES = [
  'state_invalid',
  'session_mismatch',
  'provider_denied',
  'provider_error',
  'app_config',
  'no_accounts',
  'too_many_accounts',
] as const;

const CHAT_FAILURES = [
  'app_config',
  'unreachable',
  'chat_not_found',
  'not_a_channel',
  'bot_not_admin',
  'provider_rejected',
] as const;

export const CHANNEL_ACTIONS = {
  // Without a token from the hourly limit the broker registers no app with a new server.
  'channel.connect_start': action({
    input: z.strictObject({
      workspaceId: Id,
      provider: Provider,
      instanceHost: z.string().max(253).nullable(),
      loginHint: z.string().max(253).nullable(),
      mayRegister: z.boolean(),
      sessionHash: Sha256,
      who: Who,
    }),
    answer: z.discriminatedUnion('kind', [
      z.strictObject({
        kind: z.literal('started'),
        authorizationUrl: z.string(),
        stateHash: Sha256,
      }),
      z.strictObject({ kind: z.literal('registration_needed') }),
      z.strictObject({
        kind: z.literal('failed'),
        code: z.enum(['app_config', 'rejected', 'unreachable']),
      }),
    ]),
    deadlineMs: CONNECT_DEADLINE_MS,
  }),
  // Nothing is connected yet: the app reads the person's rights again before it picks from the offer.
  'channel.connect_finish': action({
    input: z.strictObject({
      workspaceId: Id,
      provider: Provider,
      instanceHost: z.string().max(253).nullable(),
      params: z.record(z.string().max(256), z.string()).refine((params) => {
        return Object.keys(params).length <= PARAMS_MAX;
      }),
      sessionHash: Sha256,
      who: Who,
    }),
    answer: z.discriminatedUnion('kind', [
      Offered.extend({ choose: z.boolean() }),
      z.strictObject({
        kind: z.literal('failed'),
        code: z.enum(CONNECT_FAILURES),
        reason: z.record(z.string(), Code),
      }),
    ]),
    deadlineMs: CONNECT_DEADLINE_MS,
  }),
  'channel.connect_chat': action({
    input: z.strictObject({
      workspaceId: Id,
      provider: Provider,
      chat: z.string().min(1).max(128),
      who: Who,
    }),
    answer: z.discriminatedUnion('kind', [
      Offered,
      z.strictObject({ kind: z.literal('failed'), code: z.enum(CHAT_FAILURES) }),
    ]),
    deadlineMs: CONNECT_DEADLINE_MS,
  }),
  'channel.connect_candidates': action({
    input: Offer,
    answer: z.discriminatedUnion('kind', [
      z.strictObject({
        kind: z.literal('candidates'),
        provider: Provider,
        items: z.array(
          z.strictObject({
            id: z.string(),
            displayName: z.string(),
            handle: z.string().nullable(),
          }),
        ),
      }),
      NotFound,
    ]),
    deadlineMs: CONNECT_DEADLINE_MS,
  }),
  'channel.connect_pick': action({
    input: Offer.extend({
      accounts: z.union([z.literal('all'), z.array(RemoteId).min(1).max(MAX_CONNECT_ACCOUNTS)]),
    }),
    answer: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('connected'), accountIds: z.array(Id) }),
      NotFound,
      z.strictObject({ kind: z.literal('not_offered') }),
      z.strictObject({ kind: z.literal('app_config') }),
    ]),
    deadlineMs: CONNECT_DEADLINE_MS,
  }),
  'channel.connect_discard': action({
    input: Offer,
    answer: z.strictObject({ discarded: z.boolean() }),
    deadlineMs: CONNECT_DEADLINE_MS,
  }),
  'channel.disconnect': action({
    input: Channel.extend({ who: Who }),
    answer: z.strictObject({ result: z.enum(['disconnected', 'already', 'not_found']) }),
    deadlineMs: DEADLINE_MS,
  }),
  // For a workspace that is deleted for good. The broker checks itself that its 7 days are over.
  'channel.end': action({
    input: Channel.extend({ correlationId: Id }),
    answer: z.strictObject({ result: z.enum(['ended', 'already', 'not_due']) }),
    deadlineMs: DEADLINE_MS,
  }),
  'channel.revoke': action({
    input: Channel,
    answer: z.strictObject({
      result: z.enum(['revoked', 'refused', 'skipped', 'try_later']),
      flagged: z.int().nonnegative(),
    }),
    deadlineMs: CONNECT_DEADLINE_MS,
  }),
  // What comes back is only counted: the broker flags a channel or app that was refused and sends the warnings.
  'credential.refresh': action({
    input: z.strictObject({
      workspaceId: Id,
      credentialId: Id,
      task: z.enum(['refresh', 'warn']),
    }),
    answer: z.strictObject({
      result: z.enum(['refreshed', 'skipped', 'rejected', 'app', 'transient', 'not_due']),
      warning: z.enum(['sent', 'already', 'none']),
    }),
    deadlineMs: CONNECT_DEADLINE_MS,
  }),
  // The broker checks itself that the time for it has come.
  'channel.drop_data': action({
    input: Channel.extend({ what: z.enum(['credentials', 'all', 'requested']), correlationId: Id }),
    answer: z.strictObject({ due: z.boolean(), credentials: z.int().nonnegative() }),
    deadlineMs: DEADLINE_MS,
  }),
  'channel.live_options': action({
    input: Channel,
    answer: z.discriminatedUnion('kind', [
      z.strictObject({
        kind: z.literal('options'),
        nickname: z.string().nullable(),
        avatarUrl: z.string().nullable(),
        options: z.record(z.string(), z.array(Option)),
        disabled: z.array(z.string()),
        maxVideoDurationSec: z.number().nullable(),
      }),
      z.strictObject({ kind: z.literal('unreachable') }),
    ]),
    deadlineMs: NETWORK_DEADLINE_MS,
  }),
  'channel.capabilities': action({
    input: Channel,
    answer: z.strictObject({ result: z.enum(['updated', 'unreachable', 'skipped']) }),
    deadlineMs: NETWORK_DEADLINE_MS,
  }),
} as const;

const Saved = z.strictObject({ kind: z.literal('saved'), appId: Id });
const Taken = z.strictObject({ kind: z.enum(['exists', 'client_id_taken']) });
const WorkspaceApp = z.strictObject({ workspaceId: Id, provider: Provider, who: Who });
const ClientSecret = z.string().min(1).max(512);
const BotTokenChange = WorkspaceApp.extend({ botToken: z.string().min(1).max(512) });

export const APP_ACTIONS = {
  'app.register': action({
    input: WorkspaceApp.extend({
      clientId: z.string().min(1).max(512),
      clientSecret: ClientSecret,
    }),
    answer: z.discriminatedUnion('kind', [Saved, Taken]),
    deadlineMs: DEADLINE_MS,
  }),
  'app.replace_secret': action({
    input: WorkspaceApp.extend({ clientSecret: ClientSecret }),
    answer: z.discriminatedUnion('kind', [Saved, NotFound]),
    deadlineMs: DEADLINE_MS,
  }),
  // Asks the network who the bot is. Saving is a second step, so the app can read the person's rights in between.
  'app.check_bot_token': action({
    input: BotTokenChange,
    answer: z.strictObject({ result: z.enum(['checked', 'refused', 'unreachable']) }),
    deadlineMs: NETWORK_DEADLINE_MS,
  }),
  'app.save_bot_token': action({
    input: BotTokenChange,
    answer: z.discriminatedUnion('kind', [
      Saved,
      Taken,
      z.strictObject({ kind: z.enum(['bot_changed', 'not_checked']) }),
    ]),
    deadlineMs: DEADLINE_MS,
  }),
  'app.disable': action({
    input: WorkspaceApp,
    answer: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('disabled') }),
      NotFound,
    ]),
    deadlineMs: DEADLINE_MS,
  }),
} as const;

const SubjectId = z.string().min(1).max(256);

export const META_ACTIONS = {
  'meta.verify': action({
    input: z.strictObject({ provider: Provider, signedRequest: z.string().max(8 * 1024) }),
    answer: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('valid'), subjectId: SubjectId }),
      z.strictObject({ kind: z.literal('invalid') }),
    ]),
    deadlineMs: DEADLINE_MS,
  }),
  'meta.apply': action({
    input: z.strictObject({
      workspaceId: Id,
      requestId: Id,
      provider: Provider,
      kind: z.enum(['deletion', 'deauthorize']),
      subjectId: SubjectId,
    }),
    answer: z.strictObject({ changed: z.int().nonnegative() }),
    deadlineMs: DEADLINE_MS,
  }),
  'meta.empty_channel': action({
    input: z.strictObject({ workspaceId: Id, requestId: Id, accountId: Id }),
    answer: z.strictObject({ changed: z.int().nonnegative() }),
    deadlineMs: DEADLINE_MS,
  }),
} as const;
