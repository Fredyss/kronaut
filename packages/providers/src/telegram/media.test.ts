import type { MediaRef } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { conformanceProblems } from '../_kit/conformance.ts';
import { assertPublicSendOrder } from '../_kit/testing.ts';
import { telegramManifest } from './manifest.ts';
import { telegramRuntime } from './runtime.ts';
import { CREDENTIALS, call, filesFor, formOf, photo, publish, video } from './testing.ts';

const MESSAGE = { message_id: 50, chat: { id: -1001234567890 }, date: 1 };

async function publishMedia(method: string, media: readonly MediaRef[], text = 'Hello *world*') {
  const result = method === 'sendMediaGroup' ? [MESSAGE, { ...MESSAGE, message_id: 51 }] : MESSAGE;
  return publish(method === '' ? [] : [call(method, result)], {
    postType: 'media',
    item: { text, media },
    files: filesFor(media),
  });
}

async function fileOf(form: FormData, name: string) {
  const file = form.get(name);
  if (!(file instanceof File)) throw new Error(`no file part ${name}`);
  return { filename: file.name, type: file.type, text: await file.text() };
}

describe('telegram media publish', () => {
  it('sends one photo as multipart with the text as its caption', async () => {
    const outcome = await publishMedia('sendPhoto', [photo('p1')]);
    expect(outcome.value).toMatchObject({ remoteId: '50', url: 'https://t.me/kronaut_news/50' });
    const form = await formOf(outcome.calls[0]);
    expect([...form.keys()]).toEqual(['chat_id', 'disable_notification', 'caption', 'photo']);
    expect(form.get('chat_id')).toBe(CREDENTIALS.chatId);
    expect(form.get('caption')).toBe('Hello *world*');
    expect(form.get('disable_notification')).toBe('false');
    expect(await fileOf(form, 'photo')).toEqual({
      filename: '1.jpg',
      type: 'image/jpeg',
      text: 'p1',
    });
    assertPublicSendOrder(outcome.events, telegramManifest);
  });

  it('sends one video without a caption when the text is empty', async () => {
    const outcome = await publishMedia('sendVideo', [video('v1')], '');
    const form = await formOf(outcome.calls[0]);
    expect([...form.keys()]).toEqual(['chat_id', 'disable_notification', 'video']);
    expect(await fileOf(form, 'video')).toEqual({
      filename: '1.mp4',
      type: 'video/mp4',
      text: 'v1',
    });
  });

  it('sends an album with attach references, the caption on item 1 and the first message URL', async () => {
    const outcome = await publishMedia('sendMediaGroup', [photo('p1'), video('v1'), photo('p2')]);
    expect(outcome.value).toEqual({
      kind: 'published',
      remoteId: '50',
      url: 'https://t.me/kronaut_news/50',
    });
    const form = await formOf(outcome.calls[0]);
    expect(JSON.parse(String(form.get('media')))).toEqual([
      { type: 'photo', media: 'attach://file0', caption: 'Hello *world*' },
      { type: 'video', media: 'attach://file1' },
      { type: 'photo', media: 'attach://file2' },
    ]);
    expect(form.has('caption')).toBe(false);
    expect(await fileOf(form, 'file1')).toEqual({
      filename: '2.mp4',
      type: 'video/mp4',
      text: 'v1',
    });
    expect(outcome.checkpoints.at(-1)).toMatchObject({ message: { id: '50' } });
    assertPublicSendOrder(outcome.events, telegramManifest);
  });

  it.each([
    ['photo sides over 10000', [photo('p1', { width: 6_000, height: 4_001 })], 'image_too_large'],
    ['a photo ratio over 20', [photo('p1', { width: 2_100, height: 100 })], 'aspect_out_of_range'],
    ['a photo over 10 MB', [photo('p1', { bytes: 10_000_001 })], 'file_too_large'],
    ['a video over 50 MB', [video('v1', { bytes: 50_000_001 })], 'file_too_large'],
    [
      'over 50 MB in one send',
      [video('v1', { bytes: 30e6 }), video('v2', { bytes: 30e6 })],
      'too_large',
    ],
    ['a GIF', [photo('p1', { mime: 'image/gif' })], 'media_type_unsupported'],
    ['eleven items', Array.from({ length: 11 }, (_, n) => photo(`p${n}`)), 'too_many_media'],
    ['no media', [], 'media_missing'],
  ])('refuses %s before any step', async (_label, media, code) => {
    const outcome = await publishMedia('', media);
    expect(outcome.error).toEqual({ kind: 'permanent', code });
    expect(outcome.events).toEqual([]);
  });
});

describe('telegram media limits', () => {
  it('declares the Bot API upload limits and a 1024 caption on the media post type', () => {
    const media = telegramManifest.postTypes.find((type) => type.id === 'media');
    expect(media?.text).toEqual([{ counting: 'utf16', max: 1_024 }]);
    expect(media?.media).toMatchObject({
      minCount: 1,
      maxCount: 10,
      mixed: true,
      image: { maxBytes: 10_000_000, minAspect: { width: 1, height: 20 } },
      video: { mimes: ['video/mp4'], maxBytes: 50_000_000 },
      altText: { supported: false },
      aiLabel: false,
    });
    expect(conformanceProblems(telegramManifest, telegramRuntime)).toEqual([]);
  });
});
