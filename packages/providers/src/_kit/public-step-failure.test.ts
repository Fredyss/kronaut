import {
  isProviderFailure,
  type ProviderError,
  ProviderFailure,
  type PublishContext,
  type StepEffect,
} from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import { generateDpopKey, resourceClient } from '../bluesky/dpop.ts';
import { failureOf as blueskyFailure } from '../bluesky/publish.ts';
import { graphCall as facebookCall } from '../facebook/graph.ts';
import { graph as instagramGraph } from '../instagram/graph-call.ts';
import { failureFromBody as linkedinFailure } from '../linkedin/errors.ts';
import { restPost } from '../linkedin/rest.ts';
import { failureOf as mastodonFailure } from '../mastodon/publish-state.ts';
import { bodyFailure as pinterestFailure } from '../pinterest/errors.ts';
import { runtimes } from '../runtime.ts';
import { callBot } from '../telegram/api.ts';
import { graph as threadsGraph } from '../threads/graph.ts';
import { callApi as tiktokCall } from '../tiktok/api.ts';
import { failureFromBody as xFailure } from '../x-com/errors.ts';
import { failureFromBody as youtubeFailure } from '../youtube/errors.ts';
import { bodyText, callJson, isSuccess } from './call.ts';
import { discordFailure } from './discord/api.ts';
import { send } from './http.ts';
import { egressError, type ScriptedExchange, scriptedHttp, testPublishContext } from './testing.ts';

type StepCall = (ctx: PublishContext, effect: StepEffect) => Promise<unknown>;

interface Provider {
  readonly method: 'GET' | 'POST';
  readonly call: StepCall;
}

const URL_ = 'https://api.provider.test/v1/step';
const anything = z.unknown();
const dpopJwk = await generateDpopKey();

async function sendThen(
  ctx: PublishContext,
  effect: StepEffect,
  fail: (response: Awaited<ReturnType<typeof send>>) => Promise<ProviderFailure> | ProviderFailure,
): Promise<unknown> {
  const response = await send(ctx, effect, URL_, { method: 'POST' });
  if (isSuccess(response.status)) return response;
  throw await fail(response);
}

const PROVIDERS: Readonly<Record<string, Provider>> = {
  bluesky: {
    method: 'POST',
    call: async (ctx, effect) => {
      const pds = resourceClient(ctx, { accessToken: 'token', dpopJwk });
      const reply = await pds(effect, { method: 'POST', url: URL_ });
      throw new ProviderFailure(blueskyFailure(reply, effect, ctx.now()));
    },
  },
  discord: {
    method: 'POST',
    call: (ctx, effect) => sendThen(ctx, effect, (r) => discordFailure(r, effect, ctx.now())),
  },
  discord_bot: {
    method: 'POST',
    call: (ctx, effect) =>
      sendThen(ctx, effect, (r) => discordFailure(r, effect, ctx.now(), 'bot')),
  },
  facebook: {
    method: 'GET',
    call: (ctx, effect) => facebookCall(ctx, effect, { url: new URL(URL_) }, anything),
  },
  instagram: {
    method: 'GET',
    call: (ctx, effect) =>
      instagramGraph.call(ctx, { effect, url: new URL(URL_), schema: anything }),
  },
  linkedin: {
    method: 'POST',
    call: async (ctx, effect) => {
      const member = { author: 'urn:li:person:abc', token: 'token' };
      const response = await restPost(ctx, effect, member, { path: '/rest/posts', json: {} });
      throw linkedinFailure(response.status, await bodyText(response), { effect, now: ctx.now() });
    },
  },
  mastodon: {
    method: 'POST',
    call: (ctx, effect) =>
      sendThen(ctx, effect, (r) => mastodonFailure(ctx, r, effect, 'status_invalid')),
  },
  pinterest: {
    method: 'GET',
    call: (ctx, effect) => callJson(ctx, effect, { url: URL_, schema: anything }, pinterestFailure),
  },
  telegram: {
    method: 'POST',
    call: (ctx, effect) =>
      callBot(ctx, { token: '123:token', method: 'sendMessage', params: {}, effect }, anything),
  },
  threads: {
    method: 'GET',
    call: (ctx, effect) => threadsGraph.call(ctx, { effect, url: new URL(URL_), schema: anything }),
  },
  tiktok: {
    method: 'POST',
    call: (ctx, effect) =>
      tiktokCall(ctx, effect, { path: '/step/', token: 't', schema: anything }),
  },
  x_com: {
    method: 'GET',
    call: (ctx, effect) => callJson(ctx, effect, { url: URL_, schema: anything }, xFailure),
  },
  youtube: {
    method: 'GET',
    call: (ctx, effect) => callJson(ctx, effect, { url: URL_, schema: anything }, youtubeFailure),
  },
};

const OUTCOMES: Readonly<Record<string, Omit<ScriptedExchange, 'url'>>> = {
  'an egress timeout': { error: egressError('timeout') },
  'a connection reset after the send': { error: egressError('network') },
  'HTTP 500': { status: 500, json: {} },
  'HTTP 503': { status: 503, text: '' },
  'HTTP 401': { status: 401, json: {} },
};

async function failureFor(id: string, outcome: string, effect: StepEffect): Promise<ProviderError> {
  const provider = PROVIDERS[id];
  if (provider === undefined) throw new Error(`no step call for ${id}`);
  const http = scriptedHttp([
    { method: provider.method, url: /^https:\/\//, ...OUTCOMES[outcome] },
  ]);
  try {
    await provider.call(testPublishContext(http).ctx, effect);
  } catch (error) {
    if (isProviderFailure(error)) return error.error;
    throw error;
  }
  throw new Error(`${id}: ${outcome} did not fail`);
}

const GUARDED_AFTER_SEND: ReadonlySet<ProviderError['kind']> = new Set([
  'auth_expired',
  'auth_revoked',
  'app_config',
]);

const PUBLIC_401: Readonly<Record<string, { kind: ProviderError['kind']; why: string }>> = {
  bluesky: {
    kind: 'auth_expired',
    why: 'a PDS 401 invalid_token can mean expired, so the token is refreshed before it counts as revoked',
  },
  discord: {
    kind: 'auth_revoked',
    why: 'a webhook 401 means the webhook is gone; the channel must reconnect',
  },
  discord_bot: {
    kind: 'app_config',
    why: 'one bot token serves every channel, so a 401 is an app incident (ADR-0061)',
  },
  linkedin: {
    kind: 'auth_revoked',
    why: 'the runtime cannot see the stored expiry, so a 401 is a revoked token',
  },
  mastodon: { kind: 'auth_revoked', why: 'Mastodon answers 401 only for a bad token' },
  telegram: {
    kind: 'app_config',
    why: 'a 401 is a wrong or revoked workspace bot token, one token for all its channels (ADR-0075)',
  },
};

const ids = runtimes.map((runtime) => runtime.id).sort();
const cases = ids.flatMap((id) => Object.keys(OUTCOMES).map((outcome) => [id, outcome] as const));
const RETRYABLE = Object.keys(OUTCOMES).filter((outcome) => outcome !== 'HTTP 401');

function expectedOnPublic(id: string, outcome: string): ProviderError['kind'] {
  return outcome === 'HTTP 401' ? (PUBLIC_401[id]?.kind ?? 'ambiguous') : 'ambiguous';
}

describe('public step failures', () => {
  it('drives a step call for every provider in the registry', () => {
    expect(Object.keys(PROVIDERS).sort()).toEqual(ids);
  });

  it('lets a 401 deviate only to a kind the pipeline turns into unconfirmed after the send', () => {
    for (const [id, { kind, why }] of Object.entries(PUBLIC_401)) {
      expect(ids).toContain(id);
      expect(GUARDED_AFTER_SEND.has(kind), `${id}: ${why}`).toBe(true);
    }
  });

  it.each(cases)('%s: %s on a public step', async (id, outcome) => {
    expect((await failureFor(id, outcome, 'public')).kind).toBe(expectedOnPublic(id, outcome));
  });

  it.each(ids.flatMap((id) => RETRYABLE.map((outcome) => [id, outcome] as const)))(
    '%s: %s on a private step stays transient',
    async (id, outcome) => {
      expect((await failureFor(id, outcome, 'private')).kind).toBe('transient');
    },
  );
});
