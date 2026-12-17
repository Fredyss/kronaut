import {
  isProviderFailure,
  type MediaRef,
  type ProviderError,
  ProviderFailure,
  type ProviderState,
  type PublishContext,
  type PublishItem,
  type StepEffect,
} from '@kronaut/core';
import * as z from 'zod';
import { generateDpopKey, resourceClient } from '../../bluesky/dpop.ts';
import { failureOf as blueskyFailure } from '../../bluesky/publish.ts';
import { graphCall as facebookCall } from '../../facebook/graph.ts';
import type { Input as FacebookInput } from '../../facebook/publish-input.ts';
import { facebookRuntime } from '../../facebook/runtime.ts';
import { graph as instagramGraph } from '../../instagram/graph-call.ts';
import { publishMedia } from '../../instagram/publish.ts';
import * as ig from '../../instagram/testing.ts';
import { failureFromBody as linkedinFailure } from '../../linkedin/errors.ts';
import { restPost } from '../../linkedin/rest.ts';
import { linkedinRuntime } from '../../linkedin/runtime.ts';
import * as li from '../../linkedin/testing.ts';
import { failureOf as mastodonFailure } from '../../mastodon/publish-state.ts';
import { bodyFailure as pinterestFailure } from '../../pinterest/errors.ts';
import { callBot } from '../../telegram/api.ts';
import { graph as threadsGraph } from '../../threads/graph.ts';
import { publishThread } from '../../threads/publish.ts';
import * as threads from '../../threads/testing.ts';
import { callApi as tiktokCall } from '../../tiktok/api.ts';
import { failureFromBody as xFailure } from '../../x-com/errors.ts';
import { failureFromBody as youtubeFailure } from '../../youtube/errors.ts';
import { bodyText, callJson, isSuccess } from '../call.ts';
import { discordFailure } from '../discord/api.ts';
import { send } from '../http.ts';
import { type ScriptedExchange, scriptedHttp, testPublishContext } from '../testing.ts';
import { type Settled, settle } from './error-kinds.ts';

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

async function caught(step: Promise<unknown>): Promise<ProviderError> {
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

export interface StepFailure {
  readonly error: ProviderError;
  readonly checkpoints: readonly ProviderState[];
}

type Driver = (answer: Answer) => {
  readonly script: readonly ScriptedExchange[];
  readonly run: (ctx: PublishContext) => Promise<unknown>;
};

const CONTAINER = '17900000000000001';
const MAIN_ID = '18000000000000009';
const PAGE_ID = '1012345678901234';
const jpeg: MediaRef = {
  id: 'm1',
  sha256: 'a'.repeat(64),
  mime: 'image/jpeg',
  bytes: 3,
  width: 1080,
  height: 1350,
  aiGenerated: false,
};
const VIDEO_URN = 'urn:li:video:D4E0AAA';
const videoStatus = `https://api.linkedin.com/rest/videos/${encodeURIComponent(VIDEO_URN)}`;
const clip = li.ref('m1', {
  mime: 'video/mp4',
  bytes: 6,
  durationMs: 30_000,
  altText: 'Skatepark',
});
const comment: PublishItem = { position: 1, role: 'comment', text: 'Hello', media: [] };
const commentsAt: RegExp = /\/comments(?:\?|$)/;

function instagramComment() {
  const base = ig.input('image', [comment]);
  const scopes = [...base.credentials.scopes, 'instagram_business_manage_comments'];
  const chain = [{ position: 0, role: 'main', remoteId: MAIN_ID }] as const;
  return { ...base, chain, credentials: { ...base.credentials, scopes } };
}

function facebookInput(item: PublishItem, mainId?: string): FacebookInput {
  return {
    destinationId: 'dest-1',
    attemptNo: 1,
    postType: 'post',
    account: { providerAccountId: PAGE_ID },
    credentials: { accessToken: 'page-token' },
    app: {
      clientId: '1234567890123456',
      clientSecret: 's',
      publicBaseUrl: 'https://k.example.org',
    },
    settings: {},
    items: [item],
    state: {},
    ...(mainId === undefined ? {} : { chain: [{ position: 0, role: 'main', remoteId: mainId }] }),
  };
}

export const PUBLISH_STEPS: Readonly<Record<string, Driver>> = {
  instagram: (answer) => ({
    script: [
      ig.status(CONTAINER, 'FINISHED'),
      ig.quota(0),
      { method: 'POST', url: ig.PUBLISH, ...answer },
    ],
    run: (ctx) =>
      publishMedia(ctx, ig.input('image', [ig.main('Hello', [jpeg])], { container: CONTAINER })),
  }),
  'instagram comment': (answer) => ({
    script: [{ method: 'POST', url: commentsAt, ...answer }],
    run: (ctx) => publishMedia(ctx, instagramComment()),
  }),
  threads: (answer) => ({
    script: [
      threads.status(threads.CONTAINER, 'FINISHED'),
      { method: 'POST', url: threads.PUBLISH, ...answer },
    ],
    run: (ctx) =>
      publishThread(ctx, threads.input([threads.main('Hello')], { container: threads.CONTAINER })),
  }),
  facebook: (answer) => ({
    script: [{ method: 'POST', url: /\/feed$/, ...answer }],
    run: (ctx) =>
      facebookRuntime.publish(
        ctx,
        facebookInput({ position: 0, role: 'main', text: 'Hello', media: [] }),
      ),
  }),
  'facebook comment': (answer) => ({
    script: [{ method: 'POST', url: commentsAt, ...answer }],
    run: (ctx) =>
      facebookRuntime.publish(ctx, facebookInput(comment, `${PAGE_ID}_5550001112223334`)),
  }),
  'linkedin video': (answer) => ({
    script: [
      { url: videoStatus, json: { status: 'AVAILABLE' } },
      { method: 'POST', url: li.POSTS, ...answer },
    ],
    run: (ctx) =>
      linkedinRuntime.publish(
        ctx,
        li.input(li.main('Clip', [clip]), { video: VIDEO_URN }, 'video'),
      ),
  }),
};

const MEDIA = { m1: { url: 'https://media.example.org/m1', bytes: new Uint8Array([1]) } };

interface InstagramRun {
  readonly settled: Settled;
  readonly checkpoints: readonly ProviderState[];
}

export async function instagramImage(
  state: ProviderState,
  script: readonly ScriptedExchange[],
): Promise<InstagramRun> {
  const http = scriptedHttp(script);
  const test = testPublishContext(http, MEDIA);
  const settled = await settle(
    publishMedia(test.ctx, ig.input('image', [ig.main('Hello', [jpeg])], state)),
  );
  http.assertDone();
  return { settled, checkpoints: test.checkpoints };
}

export async function publishFailure(driver: string, answer: Answer): Promise<StepFailure> {
  const step = PUBLISH_STEPS[driver];
  if (step === undefined) throw new Error(`no publish step for ${driver}`);
  const { script, run } = step(answer);
  const http = scriptedHttp(script);
  const test = testPublishContext(http, MEDIA);
  const error = await caught(run(test.ctx));
  http.assertDone();
  return { error, checkpoints: test.checkpoints };
}
