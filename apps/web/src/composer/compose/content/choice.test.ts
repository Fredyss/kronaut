import { describe, expect, it } from 'vitest';
import type { Channel } from '../../../records/channels/queries.ts';
import { postTypesOf } from '../../../records/channels/testing/post-types.ts';
import { choiceFor, type ImageFacts, type MediaFacts } from './choice.ts';

const threads: Channel = {
  id: 'acct_threads',
  provider: 'threads',
  accountKind: 'personal',
  handle: '@ada',
  displayName: 'Ada on Threads',
  profileUrl: null,
  status: 'active',
  statusReason: null,
  accessExpiresAt: null,
  connectedAt: '2026-10-01T08:00:00.000Z',
  lastErrorCode: null,
  postTypes: postTypesOf('threads'),
  requiredSettings: [],
  settingOptions: {},
  signature: null,
  shortenLinks: true,
  dataRetentionDays: null,
  brandId: null,
  groupIds: [],
  preview: 'short-feed',
  manualOnly: false,
  noRepeats: false,
  warnDuplicateText: false,
  cost: null,
  insights: true,
  insightsAvailable: false,
  needsConsent: false,
};

const facebook: Channel = {
  ...threads,
  id: 'acct_facebook',
  provider: 'facebook',
  accountKind: 'page',
  handle: null,
  displayName: 'Ada Bakery',
  preview: 'pro-feed',
  postTypes: postTypesOf('facebook'),
};

const images = (
  count: number,
  facts: ImageFacts = { size: 1_000, type: 'image/png' },
): MediaFacts => ({ images: Array.from({ length: count }, () => facts), video: false });

const VIDEO: MediaFacts = { images: [], video: true };

describe('threads publish choice', () => {
  it('takes a text-only post and up to 20 JPEG or PNG images as one post type', () => {
    expect(choiceFor(threads, images(0))).toEqual({ kind: 'ok', publishType: 'post' });
    expect(choiceFor(threads, images(1, { size: 8_000_000, type: 'image/jpeg' }))).toEqual({
      kind: 'ok',
      publishType: 'post',
    });
    expect(choiceFor(threads, images(20))).toEqual({ kind: 'ok', publishType: 'post' });
  });

  it('refuses a 21st image, other types and files over 8 MB', () => {
    expect(choiceFor(threads, images(21))).toEqual({ kind: 'too_many_images', max: 20 });
    expect(choiceFor(threads, images(1, { size: 1_000, type: 'image/webp' }))).toEqual({
      kind: 'image_type_unsupported',
    });
    expect(choiceFor(threads, images(1, { size: 8_000_001, type: 'image/png' }))).toEqual({
      kind: 'image_too_large',
      maxBytes: 8_000_000,
    });
  });
});

describe('facebook publish choice', () => {
  it('takes a text-only post and up to 10 images as one post type', () => {
    expect(choiceFor(facebook, images(0))).toEqual({ kind: 'ok', publishType: 'post' });
    expect(choiceFor(facebook, images(10))).toEqual({ kind: 'ok', publishType: 'post' });
    expect(choiceFor(facebook, images(11))).toEqual({ kind: 'too_many_images', max: 10 });
  });

  it('publishes a video as a Reel', () => {
    expect(choiceFor(facebook, VIDEO)).toEqual({ kind: 'ok', publishType: 'reel' });
  });
});

describe('linkedin publish choice', () => {
  const linkedin: Channel = {
    ...threads,
    id: 'acct_linkedin',
    provider: 'linkedin',
    accountKind: 'person',
    handle: null,
    displayName: 'Ada Novák',
    postTypes: postTypesOf('linkedin'),
  };

  it('takes a text-only post and up to 20 images as one post type', () => {
    expect(choiceFor(linkedin, images(0))).toEqual({ kind: 'ok', publishType: 'post' });
    expect(choiceFor(linkedin, images(20))).toEqual({ kind: 'ok', publishType: 'post' });
    expect(choiceFor(linkedin, images(21))).toEqual({ kind: 'too_many_images', max: 20 });
  });

  it('publishes a video as a video post', () => {
    expect(choiceFor(linkedin, VIDEO)).toEqual({ kind: 'ok', publishType: 'video' });
  });
});

describe('pinterest publish choice', () => {
  const pinterest: Channel = {
    ...threads,
    id: 'acct_pin',
    provider: 'pinterest',
    postTypes: postTypesOf('pinterest'),
  };

  it('publishes one image as a Pin, two to five as a carousel and a video as a video Pin', () => {
    const big = { size: 8_000_000, type: 'image/jpeg' };
    expect(choiceFor(pinterest, images(1, big))).toEqual({ kind: 'ok', publishType: 'pin' });
    expect(choiceFor(pinterest, images(0))).toEqual({ kind: 'needs_image' });
    expect(choiceFor(pinterest, images(2))).toEqual({ kind: 'ok', publishType: 'carousel' });
    expect(choiceFor(pinterest, images(5))).toEqual({ kind: 'ok', publishType: 'carousel' });
    expect(choiceFor(pinterest, images(6))).toEqual({ kind: 'too_many_images', max: 5 });
    expect(choiceFor(pinterest, VIDEO)).toEqual({ kind: 'ok', publishType: 'video' });
    expect(choiceFor(pinterest, images(1, { size: 1_000, type: 'image/webp' }))).toEqual({
      kind: 'image_type_unsupported',
    });
    expect(choiceFor(pinterest, images(1, { size: 8_000_001, type: 'image/png' }))).toEqual({
      kind: 'image_too_large',
      maxBytes: 8_000_000,
    });
  });

  it('refuses a carousel whose images together exceed 8 MB', () => {
    const three = { size: 3_000_000, type: 'image/jpeg' };
    expect(choiceFor(pinterest, images(3, three))).toEqual({
      kind: 'images_too_large',
      maxBytes: 8_000_000,
    });
    expect(choiceFor(pinterest, images(2, three))).toEqual({ kind: 'ok', publishType: 'carousel' });
  });
});

describe('video publish choice', () => {
  const instagram: Channel = {
    ...threads,
    id: 'acct_ig',
    provider: 'instagram',
    postTypes: postTypesOf('instagram'),
  };

  it('publishes a video to Instagram as a Reel and to Threads as a video', () => {
    expect(choiceFor(instagram, VIDEO)).toEqual({ kind: 'ok', publishType: 'reel' });
    expect(choiceFor(instagram, images(0))).toEqual({ kind: 'needs_image' });
    expect(choiceFor(threads, VIDEO)).toEqual({ kind: 'ok', publishType: 'video' });
  });

  it('publishes YouTube only with a video', () => {
    const youtube: Channel = {
      ...threads,
      id: 'acct_yt',
      provider: 'youtube',
      postTypes: postTypesOf('youtube'),
    };
    expect(choiceFor(youtube, VIDEO)).toEqual({ kind: 'ok', publishType: 'video' });
    expect(choiceFor(youtube, images(0))).toEqual({ kind: 'needs_video' });
  });

  it('publishes text, images or a video to Discord as one message', () => {
    const discord: Channel = {
      ...threads,
      id: 'acct_dc',
      provider: 'discord',
      postTypes: postTypesOf('discord'),
    };
    expect(choiceFor(discord, images(0))).toEqual({ kind: 'ok', publishType: 'message' });
    expect(choiceFor(discord, VIDEO)).toEqual({ kind: 'ok', publishType: 'message' });
    expect(choiceFor(discord, images(11))).toEqual({ kind: 'too_many_images', max: 10 });
  });

  it('marks video as unsupported on the other networks', () => {
    const bluesky: Channel = {
      ...threads,
      id: 'acct_bsky',
      provider: 'bluesky',
      postTypes: postTypesOf('bluesky'),
    };
    expect(choiceFor(bluesky, VIDEO)).toEqual({ kind: 'video_unsupported' });
  });
});

describe('limits the server enforces', () => {
  const on = (provider: string): Channel => ({
    ...threads,
    id: `acct_${provider}`,
    provider,
    postTypes: postTypesOf(provider),
  });

  it('refuses a fifth image on Bluesky and a 21st on Instagram', () => {
    expect(choiceFor(on('bluesky'), images(4))).toEqual({ kind: 'ok', publishType: 'post' });
    expect(choiceFor(on('bluesky'), images(5))).toEqual({ kind: 'too_many_images', max: 4 });
    const jpeg = { size: 1_000, type: 'image/jpeg' };
    expect(choiceFor(on('instagram'), images(20, jpeg))).toEqual({
      kind: 'ok',
      publishType: 'carousel',
    });
    expect(choiceFor(on('instagram'), images(21, jpeg))).toEqual({
      kind: 'too_many_images',
      max: 20,
    });
  });

  it('takes a Mastodon image up to 16 MiB', () => {
    const at = (size: number) => images(1, { size, type: 'image/png' });
    expect(choiceFor(on('mastodon'), at(16_777_216))).toEqual({ kind: 'ok', publishType: 'post' });
    expect(choiceFor(on('mastodon'), at(16_777_217))).toEqual({
      kind: 'image_too_large',
      maxBytes: 16_777_216,
    });
  });

  it('finds no post type for a Facebook video with images or YouTube images', () => {
    const both: MediaFacts = { ...images(1), video: true };
    expect(choiceFor(on('facebook'), both)).toEqual({ kind: 'unsupported' });
    expect(choiceFor(on('youtube'), images(1))).toEqual({ kind: 'unsupported' });
  });

  it('follows the limits a Mastodon server reports for the account', () => {
    const own = on('mastodon').postTypes.map((type) =>
      type.media.image === null
        ? type
        : {
            ...type,
            media: {
              ...type.media,
              maxCount: 8,
              image: { mimes: ['image/png'], maxBytes: 10_485_760 },
            },
          },
    );
    const account: Channel = { ...on('mastodon'), postTypes: own };
    expect(choiceFor(account, images(8))).toEqual({ kind: 'ok', publishType: 'post' });
    expect(choiceFor(account, images(1, { size: 12_000_000, type: 'image/png' }))).toEqual({
      kind: 'image_too_large',
      maxBytes: 10_485_760,
    });
    expect(choiceFor(account, images(1, { size: 1_000, type: 'image/avif' }))).toEqual({
      kind: 'image_type_unsupported',
    });
  });

  it('tries the next post type when the first refuses the files', () => {
    const [post] = on('mastodon').postTypes;
    if (post === undefined) throw new Error('no Mastodon post type');
    const small = {
      ...post,
      id: 'small',
      media: { ...post.media, image: { mimes: ['image/png'], maxBytes: 1_000 } },
    };
    const account: Channel = { ...on('mastodon'), postTypes: [small, post] };
    const big = images(1, { size: 2_000, type: 'image/png' });
    expect(choiceFor(account, big)).toEqual({ kind: 'ok', publishType: 'post' });
    const huge = images(1, { size: 20_000_000, type: 'image/png' });
    expect(choiceFor(account, huge)).toEqual({ kind: 'image_too_large', maxBytes: 1_000 });
  });

  it('marks a channel without post types as unsupported', () => {
    expect(choiceFor({ ...on('mastodon'), postTypes: [] }, images(0))).toEqual({
      kind: 'unsupported',
    });
  });

  it('takes images and a video together where the network allows it', () => {
    const both: MediaFacts = { ...images(2), video: true };
    expect(choiceFor(on('telegram'), both)).toEqual({ kind: 'ok', publishType: 'media' });
    expect(choiceFor(on('telegram'), images(0))).toEqual({ kind: 'ok', publishType: 'message' });
  });
});
