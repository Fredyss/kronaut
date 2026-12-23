import { afterEach, expect, it, vi } from 'vitest';
import { pngFixture } from '../media/testing.ts';
import { type CallDeps, callModel } from './call.ts';
import type { Context } from './context/gather.ts';
import type { Prompt } from './model/model.ts';
import { fakeModel, proposing } from './testing/fake-model.ts';

const PROMPT: Prompt = { system: '', input: '{}', schema: {}, images: 0 };
const LIMIT_MS = 120;

function context(images: readonly string[]): Context {
  return {
    prompt: PROMPT,
    images,
    offered: { posts: 1, channelIds: ['a'], mediaIds: images, times: [] },
    known: { texts: [], domains: [], website: null },
    brandId: null,
  };
}

function call(deps: Partial<CallDeps>, images: readonly string[] = []) {
  const model = fakeModel();
  const readImage = async () => pngFixture({ width: 8, height: 8 });
  return callModel(
    { model, readImage, timeLimitMs: LIMIT_MS, ...deps },
    { workspaceId: 'w', kind: 'brief', context: context(images) },
  );
}

function stalling() {
  const model = fakeModel();
  model.reply = (_asked, signal) =>
    new Promise((resolve) => {
      signal.addEventListener('abort', () =>
        resolve({ reason: 'too_much', cost: 'unknown', cause: 'time_limit' }),
      );
    });
  return model;
}

const slowly = (ms: number) => async () => {
  await new Promise((resolve) => setTimeout(resolve, ms));
  return pngFixture({ width: 8, height: 8 });
};

afterEach(() => vi.restoreAllMocks());

it('is too much when the AI company takes the whole time', async () => {
  expect(await call({ model: stalling() })).toEqual({
    answer: { status: 'failed', reason: 'too_much' },
    cost: 'unknown',
    cause: 'time_limit',
  });
});

it('costs nothing when the time is up before the call', async () => {
  const model = fakeModel();
  const called = await call({ model, readImage: slowly(LIMIT_MS + 50) }, ['one']);
  expect(called).toMatchObject({ answer: { reason: 'busy' }, cost: 'nothing' });
  expect(model.asked).toEqual([]);
});

it('opens no further image once one of them failed', async () => {
  const readImage = vi.fn(() => Promise.reject(new Error('gone')));
  const called = await call({ readImage }, ['one', 'two']);
  expect(called).toMatchObject({ answer: { reason: 'image' }, cost: 'nothing' });
  expect(readImage).toHaveBeenCalledTimes(1);
});

it.each([
  ['a channel that was not offered', { channel_texts: [{ channel: 2, text: 'x' }] }],
  ['a channel twice', { channel_texts: [1, 1].map((channel) => ({ channel, text: 'x' })) }],
  ['an image that was not sent', { alt_texts: [{ image: 1, alt_text: 'x' }] }],
  ['a time that was not offered', { time: 1 }],
  ['a number that is not whole', { time: 0.5 }],
  ['an empty text', { text: ' \n' }],
  ['a text over the composer’s', { text: 'a'.repeat(10_001) }],
  ['a character the database can not hold', { text: 'a\u0000b' }],
  ['half a character', { text: 'a\ud83d' }],
  ['a field nobody asked for', { publish: true }],
])('finds an answer with %s unusable, at its real cost', async (_, post) => {
  const model = fakeModel();
  model.reply = proposing(post);
  expect(await call({ model })).toMatchObject({
    answer: { status: 'failed', reason: 'unusable' },
    cost: { microUsd: 200_000 },
  });
});

it('gives texts in NFC with plain line breaks', async () => {
  const model = fakeModel();
  model.reply = proposing({ text: 'Dobry\u0301\r\nden' });
  expect(await call({ model })).toMatchObject({
    answer: { proposals: [{ text: 'Dobrý\nden' }] },
  });
});
