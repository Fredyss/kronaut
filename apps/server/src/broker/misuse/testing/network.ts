import type { EgressRequest, EgressResponse, HttpClient } from '@kronaut/egress';
import {
  APP_SECRET,
  BOT_TOKEN,
  GRAPH,
  MASTODON_HOST,
  networkOf,
  respond,
} from '../../channels/testing.ts';

// Real processes ask it too, and nobody can ever have this name.
export const OTHER_SERVER = 'other.invalid';
export const DUB_HOST = 'api.dub.co';
export const REMOTE_ID = '900';
export const REEL_ID = '990';
// A post with this text gets no usable answer, so nobody knows whether it was made.
export const UNANSWERED = 'Nobody knows';

interface Sent {
  readonly url: string;
  readonly host: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
  // The request as it is, and with everything in it decoded.
  readonly text: string;
}

export interface KnownSecret {
  readonly text: string;
  readonly owner: string;
  readonly hosts: readonly string[];
}

const HOSTS: Readonly<Record<string, string>> = {
  facebook: 'graph.facebook.com',
  telegram: 'api.telegram.org',
  tiktok: 'open.tiktokapis.com',
  x_com: 'api.x.com',
  youtube: 'www.googleapis.com',
};
const BOT_ID = '444444';
// A name that the app shows, where a network can repeat what it got too.
const ECHO = 'the whole request';
const SCRIPTED = /CANARY_(?:access_9d1f|refresh_4b|bot_token)(?!\w)|CANARY\/app\+secret=71(?!\w)/g;
const STATUS = `https://${MASTODON_HOST}/api/v1/statuses`;
const POSTED = { id: REMOTE_ID, url: `https://${MASTODON_HOST}/@alice/${REMOTE_ID}` };
const DUB_LINK = { id: 'link_1', shortLink: 'https://dub.sh/abc', url: 'https://example.org' };
const MORE: Readonly<Record<string, object>> = {
  [`POST ${STATUS}`]: POSTED,
  [`GET ${STATUS}/${REMOTE_ID}`]: { ...POSTED, favourites_count: 3 },
  [`GET https://${DUB_HOST}/links`]: DUB_LINK,
  [`POST https://${DUB_HOST}/links`]: DUB_LINK,
  [`GET https://${DUB_HOST}/links/info`]: { ...DUB_LINK, clicks: 4 },
  [`GET ${GRAPH}/${REEL_ID}`]: {
    status: { video_status: 'error', publishing_phase: { error: { message: ECHO } } },
  },
  'POST https://open.tiktokapis.com/v2/post/publish/creator_info/query/': {
    data: { creator_nickname: ECHO, privacy_level_options: ['SELF_ONLY'] },
    error: { code: 'ok' },
  },
  'GET https://www.googleapis.com/youtube/v3/videos': {
    items: [{ status: { uploadStatus: 'processed' } }],
  },
  'POST https://www.googleapis.com/upload/youtube/v3/thumbnails/set': {},
};

export const sent: Sent[] = [];
export const secrets: KnownSecret[] = [];
const owners: string[] = [];
let asked = '';

// The networks hand out their secrets to whoever asks now, so each secret says whose it is.
export function answersFor(owner: string): void {
  if (!owners.includes(owner)) owners.push(owner);
  asked = owner;
}

export function keepSecret(text: string, owner: string, ...hosts: string[]): string {
  if (!secrets.some((known) => known.text === text)) secrets.push({ text, owner, hosts });
  return text;
}

function botIdOf(owner: string): string {
  return String(Number(BOT_ID) + owners.indexOf(owner));
}

export function botTokenOf(owner: string): string {
  const token = `${BOT_TOKEN.replace(BOT_ID, botIdOf(owner))}_${owner}`;
  return keepSecret(token, owner, HOSTS.telegram ?? '');
}

function handedOut(answer: string, provider: string, host: string): string {
  const [name] = host.split('.');
  return answer.replaceAll(BOT_ID, botIdOf(asked)).replaceAll(SCRIPTED, (secret) => {
    if (BOT_TOKEN.endsWith(secret)) return `${secret}_${asked}`;
    // Every workspace on a server shares the app registered there.
    const owner = secret === APP_SECRET ? 'server' : asked;
    return keepSecret(`${secret}_${owner}_${provider}_${name}`, owner, HOSTS[provider] ?? host);
  });
}

function decoded(text: string): string {
  try {
    return decodeURIComponent(text.replaceAll('+', ' '));
  } catch {
    return '';
  }
}

function inBasic(header: string): string {
  if (!header.startsWith('Basic ')) return '';
  const pair = Buffer.from(header.slice('Basic '.length), 'base64').toString('utf8');
  return `${pair} ${decoded(pair)}`;
}

function record(url: URL, init: EgressRequest): string {
  const headers = { ...init.headers };
  const body = typeof init.body === 'string' ? init.body : '';
  const plain = [url.href, body, ...Object.values(headers)];
  const text = [...plain, ...plain.map(decoded), ...Object.values(headers).map(inBasic)].join('\n');
  sent.push({ url: url.href, host: url.host, headers, body, text });
  return text;
}

async function scripted(provider: string, url: URL, init: EgressRequest): Promise<unknown> {
  const known = new URL(url.href.replace(botTokenOf(asked), BOT_TOKEN));
  if (known.host === OTHER_SERVER) known.host = MASTODON_HOST;
  const more = MORE[`${init.method ?? 'GET'} ${known.origin}${known.pathname}`];
  if (more !== undefined) return more;
  const answer = await networkOf({ id: provider }).request(known, init);
  return answer.status === 200 ? await answer.json() : undefined;
}

// Every answer repeats the whole request, as a network might do in an error.
export function echoingNetwork(provider: string): HttpClient {
  return {
    async request(input, init: EgressRequest = {}): Promise<EgressResponse> {
      const url = new URL(String(input));
      const echo = record(url, init);
      const answer = await scripted(provider, url, init);
      const failed = answer === undefined;
      const lost = init.method === 'POST' && decoded(String(init.body)).includes(UNANSWERED);
      const full = failed
        ? { error: echo, error_description: echo, message: echo }
        : { ...(answer as object), echo };
      const answered = JSON.stringify(full).replaceAll(ECHO, JSON.stringify(echo).slice(1, -1));
      const text = handedOut(answered, provider, url.host);
      return { ...respond(url.href, JSON.parse(text)), status: lost ? 503 : failed ? 400 : 200 };
    },
    fetch: () => Promise.reject(new Error('networks are asked with request()')),
  };
}
