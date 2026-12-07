import {
  isProviderFailure,
  type MediaRef,
  type ProviderState,
  type PublishInput,
} from '@kronaut/core';
import {
  type RecordedRequest,
  type ScriptedExchange,
  scriptedHttp,
  testPublishContext,
} from '../_kit/testing.ts';
import type { TiktokConsent } from './consent.ts';
import type { TiktokSettings } from './manifest.ts';
import type { TiktokCredentials } from './oauth.ts';
import { tiktokRuntime } from './runtime.ts';

export const TOKEN = 'tiktok-access-canary-5b2e';
export const REFRESH = 'tiktok-refresh-canary-90af';
export const API = 'https://open.tiktokapis.com/v2';
export const CREATOR_URL = `${API}/post/publish/creator_info/query/`;
export const INIT_URL = `${API}/post/publish/video/init/`;
export const STATUS_URL = `${API}/post/publish/status/fetch/`;
export const UPLOAD_URL =
  'https://open-upload.tiktokapis.com/video/?upload_id=67890&upload_token=CANARY';
export const PUBLISH_ID = 'v_pub_file~v2-1.123456789';
export const SENT_AT = '2026-10-21T12:00:00.000Z';

export const CONSENT: TiktokConsent = {
  privacyLevel: 'MUTUAL_FOLLOW_FRIENDS',
  allowComment: true,
  allowDuet: true,
  allowStitch: false,
  disclosure: { yourBrand: false, brandedContent: false },
};

const OK = { code: 'ok', message: '', log_id: 'log-1' };

export function envelope(data: unknown, error: unknown = OK): unknown {
  return { data, error };
}

export function tiktokError(status: number, code: string, url: string, method = 'POST') {
  return { method, url, status, json: { error: { code, message: code, log_id: 'log-2' } } };
}

export const PUBLIC_CREATOR = {
  creator_avatar_url: 'https://p16.tiktokcdn.example/avatar.jpeg',
  creator_username: 'kronaut.test',
  creator_nickname: 'Kronaut Test',
  privacy_level_options: ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'SELF_ONLY'],
  comment_disabled: false,
  duet_disabled: false,
  stitch_disabled: false,
  max_video_post_duration_sec: 600,
};

export function creatorInfo(extra: Partial<typeof PUBLIC_CREATOR> = {}): ScriptedExchange {
  return { method: 'POST', url: CREATOR_URL, json: envelope({ ...PUBLIC_CREATOR, ...extra }) };
}

export function initialized(uploadUrl = UPLOAD_URL): ScriptedExchange {
  return {
    method: 'POST',
    url: INIT_URL,
    json: envelope({ publish_id: PUBLISH_ID, upload_url: uploadUrl }),
  };
}

export function chunk(status: number): ScriptedExchange {
  return { method: 'PUT', url: UPLOAD_URL, status };
}

export function status(data: Readonly<Record<string, unknown>>): ScriptedExchange {
  return { method: 'POST', url: STATUS_URL, json: envelope(data) };
}

export function json(request: RecordedRequest | undefined): unknown {
  if (typeof request?.body !== 'string') throw new Error('expected a JSON body');
  return JSON.parse(request.body);
}

export interface RunOptions {
  readonly size?: number;
  readonly consent?: unknown;
  readonly settings?: TiktokSettings;
  readonly state?: ProviderState;
  readonly ref?: Partial<MediaRef>;
}

function clip(size: number, extra: Partial<MediaRef> = {}): MediaRef {
  return {
    id: 'v1',
    sha256: 'b'.repeat(64),
    mime: 'video/mp4',
    bytes: size,
    width: 1080,
    height: 1920,
    durationMs: 30_000,
    aiGenerated: false,
    ...extra,
  };
}

export function input(options: RunOptions = {}): PublishInput<TiktokCredentials, TiktokSettings> {
  return {
    destinationId: 'dest-1',
    attemptNo: 1,
    postType: 'video',
    account: { providerAccountId: 'open-id-1' },
    credentials: { accessToken: TOKEN, refreshToken: REFRESH },
    app: { clientId: 'clientkey1', clientSecret: 's', publicBaseUrl: 'https://k.example.org' },
    settings: options.settings ?? {},
    consent: 'consent' in options ? options.consent : CONSENT,
    items: [
      {
        position: 0,
        role: 'main',
        text: 'Behind the scenes',
        media: [clip(options.size ?? 10, options.ref)],
      },
    ],
    state: options.state ?? {},
  };
}

type Action = 'publish' | 'poll' | 'verify';

export async function run(
  action: Action,
  exchanges: readonly ScriptedExchange[],
  options: RunOptions = {},
) {
  const http = scriptedHttp(exchanges);
  const size = options.size ?? 10;
  const context = testPublishContext(http, {
    v1: { url: 'https://media.example.org/v1', bytes: new Uint8Array(size).fill(7) },
  });
  const invoke = tiktokRuntime[action];
  if (invoke === undefined) throw new Error(`tiktok has no ${action}`);
  const outcome = await invoke(context.ctx, input(options)).then(
    (result: unknown) => ({ result, error: undefined }),
    (error: unknown) => {
      if (isProviderFailure(error)) return { result: undefined, error: error.error };
      throw error;
    },
  );
  http.assertDone();
  return { ...outcome, calls: http.calls, ...context };
}
