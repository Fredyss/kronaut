import type { DraftItem, DraftMedia } from '@kronaut/compose';
import {
  type ItemRole,
  isProviderFailure,
  type MediaRef,
  type PostTypeSpec,
  type ProviderManifest,
  type ProviderRuntime,
  type PublishContext,
  type PublishInput,
} from '@kronaut/core';
import { Temporal } from 'temporal-polyfill';

const NUMERIC_ID = '17841400000000001';
const DID = 'did:plc:ewvi7nxzyoun6zhxrhs64oiz';
const NOW = Temporal.Instant.from('2026-10-21T12:00:00Z');

const { privateKey } = await crypto.subtle.generateKey(
  { name: 'ECDSA', namedCurve: 'P-256' },
  true,
  ['sign', 'verify'],
);
const { kty, crv, x, y, d } = await crypto.subtle.exportKey('jwk', privateKey);

const CREDENTIALS = {
  accessToken: 'token',
  refreshToken: 'refresh',
  issuedAt: '2026-10-01T00:00:00Z',
  scopes: [
    'instagram_business_manage_comments',
    'pages_manage_engagement',
    'threads_manage_replies',
  ],
  userId: NUMERIC_ID,
  did: DID,
  pds: 'https://pds.example.org',
  issuer: 'https://pds.example.org',
  tokenEndpoint: 'https://pds.example.org/oauth/token',
  dpopJwk: { kty, crv, x, y, d },
  webhookId: NUMERIC_ID,
  webhookToken: 'webhook',
  guildId: NUMERIC_ID,
  channelId: NUMERIC_ID,
  botUserId: NUMERIC_ID,
  chatId: '-1001234567890',
  botId: '123456789',
};

const SETTINGS: Readonly<Record<string, unknown>> = {
  youtube: { title: 'A title', madeForKids: false },
  pinterest: { boardId: NUMERIC_ID },
};

const CONSENT = {
  privacyLevel: 'SELF_ONLY',
  allowComment: true,
  allowDuet: true,
  allowStitch: true,
  disclosure: { yourBrand: false, brandedContent: false },
};

const PARENT = {
  position: 0,
  role: 'main',
  remoteId: NUMERIC_ID,
} as const;

const AT_PARENT = {
  ...PARENT,
  remoteId: `at://${DID}/app.bsky.feed.post/3l6oveex3ii2l`,
  anchor: { cid: 'bafyreie5cvv4h45feadgeuwhbcutmh6t2ceseocckahdoe6uat64zmz454' },
};

function refOf(media: DraftMedia): MediaRef {
  const { id = 'missing', kind: _kind, cover, ...file } = media;
  const sha256 = 'a'.repeat(64);
  const picture = cover && { ...cover, id: `${id}-cover`, sha256, aiGenerated: false };
  return {
    ...file,
    id,
    sha256,
    aiGenerated: false,
    ...(picture === undefined ? {} : { cover: picture }),
  };
}

function inputFor(
  manifest: ProviderManifest,
  postType: string,
  item: DraftItem,
): PublishInput<unknown, unknown> {
  const { role, text, media } = item;
  const position = role === 'main' ? 0 : 1;
  return {
    destinationId: 'dest-1',
    attemptNo: 1,
    postType,
    account: { providerAccountId: NUMERIC_ID, handle: 'ada' },
    credentials: CREDENTIALS,
    app: {
      clientId: 'client',
      clientSecret: 'secret',
      botToken: '123456789:token',
      publicBaseUrl: 'https://k.example.org',
      instanceHost: 'social.example.org',
    },
    settings: manifest.settings.parse(SETTINGS[manifest.id] ?? {}),
    consent: CONSENT,
    items: [{ position, role, text, media: media.map(refOf) }],
    ...(role === 'main' ? {} : { chain: [manifest.id === 'bluesky' ? AT_PARENT : PARENT] }),
    state: {},
  };
}

// What the publish code refuses before its first request, or null once it has sent one.
export async function refusalBeforeSending(
  manifest: ProviderManifest,
  runtime: ProviderRuntime,
  postType: string,
  item: DraftItem,
): Promise<string | null> {
  let sent = false;
  const request = () => {
    sent = true;
    return Promise.reject(new Error('sent'));
  };
  const log = () => {};
  const ctx: PublishContext = {
    http: { request, fetch: request },
    logger: { debug: log, info: log, warn: log, error: log },
    signal: new AbortController().signal,
    now: () => NOW,
    media: {
      signedUrl: async (id) => `https://media.example.org/${id}`,
      read: async () => new Uint8Array(8),
    },
    step: async () => {},
    checkpoint: async () => {},
  };
  try {
    await runtime.publish(ctx, inputFor(manifest, postType, item));
  } catch (error) {
    if (sent) return null;
    if (isProviderFailure(error)) return JSON.stringify(error.error);
    throw error;
  }
  return null;
}

const EMOJI = ['👍🏽', '👨‍👩‍👧‍👦', 'é', '🎉'];

function around(limit: number | undefined, or: number): number[] {
  const max = limit ?? or;
  return [max, max + 1];
}

export function textsFor({ text, maxHashtags, maxMentions }: PostTypeSpec): string[] {
  const longest = text.flatMap(({ max }) => [
    'a'.repeat(max),
    'a'.repeat(max + 1),
    ...EMOJI.map((emoji) => emoji.repeat(Math.ceil(max / emoji.length))),
    ...EMOJI.map((emoji) => emoji.repeat(max)),
  ]);
  return [
    '',
    ' ',
    '\n \u00a0\t',
    '\u200b',
    'Hello',
    '#',
    '@ada #one\n#two',
    ...around(maxHashtags, 30).map((count) => '#a '.repeat(count)),
    ...around(maxMentions, 20).map((count) => '@a '.repeat(count)),
    ...longest,
  ];
}

const SIDES = [
  1, 270, 320, 480, 539, 540, 720, 959, 960, 1_080, 1_350, 1_920, 4_000, 5_000, 5_001, 10_000,
];

function filesOf(kind: 'image' | 'video', { media }: PostTypeSpec): DraftMedia[] {
  const limits = media[kind];
  const mimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4'].filter((mime) =>
    mime.startsWith(kind),
  );
  const { maxBytes } = limits ?? { maxBytes: 1_000_000 };
  const { minDurationMs = 1_000, maxDurationMs = 60_000 } = media.video ?? {};
  const file = {
    id: 'file',
    kind,
    mime: limits?.mimes[0] ?? mimes[0] ?? '',
    bytes: 1_000,
    width: 1_080,
    height: kind === 'image' ? 1_080 : 1_920,
    ...(kind === 'image' ? {} : { durationMs: Math.min(10_000, maxDurationMs) }),
  };
  const { maxLength } = media.altText;
  const lengths = [maxLength, maxLength + 1, 500, 1_000];
  const { width: _width, height: _height, ...unmeasured } = file;
  const shared: DraftMedia[] = [
    file,
    unmeasured,
    ...mimes.map((mime) => ({ ...file, mime })),
    ...[1, maxBytes, maxBytes + 1].map((bytes) => ({ ...file, bytes })),
    ...SIDES.flatMap((width) => SIDES.map((height) => ({ ...file, width, height }))),
    ...['a', ...EMOJI].flatMap((letter) =>
      lengths.map((length) => ({ ...file, altText: letter.repeat(length) })),
    ),
  ];
  if (kind === 'image') return shared;
  const { durationMs: _duration, ...timeless } = file;
  const durations = [minDurationMs - 1, minDurationMs, maxDurationMs, maxDurationMs + 1];
  return [
    ...shared,
    timeless,
    ...durations.map((durationMs) => ({ ...file, durationMs })),
    ...['image/jpeg', 'image/png', 'image/webp'].flatMap((mime) =>
      [1_000, 8_000_000, 20_000_000].map((bytes) => ({ ...file, cover: { mime, bytes } })),
    ),
  ];
}

function numbered(file: DraftMedia, count: number): DraftMedia[] {
  return Array.from({ length: count }, (_, index) => ({ ...file, id: `file-${index}` }));
}

export function mediaFor(spec: PostTypeSpec): DraftMedia[][] {
  const [images, videos] = [filesOf('image', spec), filesOf('video', spec)];
  const { minCount, maxCount, maxTotalBytes = 50_000_000 } = spec.media;
  const sets = [images, videos].flatMap((files) => {
    const [file] = files;
    if (file === undefined) return [];
    const least = numbered(file, Math.max(1, minCount) - 1);
    return [
      ...files.map((changed) => [changed, ...least]),
      ...[2, 4, 5, 10, 11, maxCount, maxCount + 1].map((count) => numbered(file, count)),
      [file, file],
      ...[2, 3].flatMap((count) =>
        [0, 1].map((more) => numbered({ ...file, bytes: maxTotalBytes / count + more }, count)),
      ),
    ];
  });
  const mixed = [images, videos].flatMap(([file]) => (file === undefined ? [] : [file]));
  return [[], ...sets, mixed, [...mixed].reverse()];
}

export function rolesOf({ thread, comment }: PostTypeSpec): ItemRole[] {
  return [
    'main',
    ...(thread === undefined ? [] : (['thread'] as const)),
    ...(comment === undefined ? [] : (['comment'] as const)),
  ];
}
