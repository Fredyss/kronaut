import {
  isProviderFailure,
  type ProviderError,
  ProviderFailure,
  type PublishContext,
  type StepEffect,
} from '@kronaut/core';
import * as z from 'zod';
import { generateDpopKey, resourceClient } from '../../bluesky/dpop.ts';
import { failureOf as blueskyFailure } from '../../bluesky/publish.ts';
import { graphCall as facebookCall } from '../../facebook/graph.ts';
import { graph as instagramGraph } from '../../instagram/graph-call.ts';
import { failureFromBody as linkedinFailure } from '../../linkedin/errors.ts';
import { restPost } from '../../linkedin/rest.ts';
import { failureOf as mastodonFailure } from '../../mastodon/publish-state.ts';
import { bodyFailure as pinterestFailure } from '../../pinterest/errors.ts';
import { callBot } from '../../telegram/api.ts';
import { graph as threadsGraph } from '../../threads/graph.ts';
import { callApi as tiktokCall } from '../../tiktok/api.ts';
import { failureFromBody as xFailure } from '../../x-com/errors.ts';
import { failureFromBody as youtubeFailure } from '../../youtube/errors.ts';
import { bodyText, callJson, isSuccess } from '../call.ts';
import { discordFailure } from '../discord/api.ts';
import { send } from '../http.ts';
import { type ScriptedExchange, scriptedHttp, testPublishContext } from '../testing.ts';

type StepCall = (ctx: PublishContext, effect: StepEffect) => Promise<unknown>;

interface Provider {
  readonly method: 'GET' | 'POST';
  readonly call: StepCall;
}

export type Answer = Omit<ScriptedExchange, 'url' | 'method'>;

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

export const PROVIDERS: Readonly<Record<string, Provider>> = {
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

export async function caught(step: Promise<unknown>): Promise<ProviderError> {
  try {
    await step;
  } catch (error) {
    if (isProviderFailure(error)) return error.error;
    throw error;
  }
  throw new Error('the step did not fail');
}

export async function failureFor(
  id: string,
  answers: readonly Answer[],
  effect: StepEffect,
): Promise<ProviderError> {
  const provider = PROVIDERS[id];
  if (provider === undefined) throw new Error(`no step call for ${id}`);
  const http = scriptedHttp(
    answers.map((answer) => ({ method: provider.method, url: /^https:\/\//, ...answer })),
  );
  return caught(provider.call(testPublishContext(http).ctx, effect));
}
