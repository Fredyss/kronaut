import {
  type Account,
  isProviderFailure,
  type MediaRef,
  type ProviderApp,
  type ProviderError,
  type PublishItem,
} from '@kronaut/core';
import {
  type RecordedRequest,
  type ScriptedExchange,
  scriptedHttp,
  type TestMedia,
  testBaseContext,
  testPublishContext,
} from '../_kit/testing.ts';
import type { TelegramCredentials } from './credentials.ts';
import type { Input } from './publish.ts';
import { telegramRuntime } from './runtime.ts';

export const BOT_TOKEN = '123456:TEST_CANARY_telegram_token';
export const APP: ProviderApp = {
  clientId: '123456',
  botToken: BOT_TOKEN,
  publicBaseUrl: 'https://k.example.org',
};
export const CREDENTIALS: TelegramCredentials = { chatId: '-1001234567890', botId: '123456' };

export function methodUrl(method: string): string {
  return `https://api.telegram.org/bot${BOT_TOKEN}/${method}`;
}

export function call(method: string, result: unknown, status = 200): ScriptedExchange {
  const json = status === 200 ? { ok: true, result } : result;
  return { method: 'POST', url: methodUrl(method), status, json };
}

export function failure(method: string, status: number, description: string, extra = {}) {
  return call(method, { ok: false, error_code: status, description, ...extra }, status);
}

interface Outcome<T> {
  readonly value: T | undefined;
  readonly error: ProviderError | undefined;
  readonly thrown: unknown;
}

async function settle<T>(promise: Promise<T>): Promise<Outcome<T>> {
  try {
    return { value: await promise, error: undefined, thrown: undefined };
  } catch (thrown) {
    if (!isProviderFailure(thrown)) throw thrown;
    return { value: undefined, error: thrown.error, thrown };
  }
}

export async function connect(exchanges: readonly ScriptedExchange[], chat = '@kronaut_news') {
  const http = scriptedHttp(exchanges);
  const outcome = await settle(
    telegramRuntime.connectChat(testBaseContext(http), { app: APP, chat }),
  );
  http.assertDone();
  return { ...outcome, calls: http.calls };
}

export async function identify(exchanges: readonly ScriptedExchange[], token = BOT_TOKEN) {
  const http = scriptedHttp(exchanges);
  const outcome = await settle(telegramRuntime.identifyBot(testBaseContext(http), token));
  http.assertDone();
  return outcome;
}

export interface PublishOptions {
  readonly item?: Partial<PublishItem>;
  readonly account?: Account;
  readonly state?: Record<string, unknown>;
  readonly app?: ProviderApp;
  readonly postType?: string;
  readonly files?: Readonly<Record<string, TestMedia>>;
}

function publishInput(options: PublishOptions = {}): Input {
  return {
    destinationId: '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b',
    attemptNo: 1,
    postType: options.postType ?? 'message',
    account: options.account ?? { providerAccountId: CREDENTIALS.chatId, handle: '@kronaut_news' },
    credentials: CREDENTIALS,
    app: options.app ?? APP,
    settings: {},
    items: [{ position: 0, role: 'main', text: 'Hello *world*', media: [], ...options.item }],
    state: options.state ?? {},
  };
}

export async function publish(exchanges: readonly ScriptedExchange[], options?: PublishOptions) {
  const http = scriptedHttp(exchanges);
  const context = testPublishContext(http, options?.files);
  const outcome = await settle(telegramRuntime.publish(context.ctx, publishInput(options)));
  http.assertDone();
  return { ...outcome, ...context, calls: http.calls };
}

export function photo(id: string, extra: Partial<MediaRef> = {}): MediaRef {
  return {
    id,
    sha256: id,
    mime: 'image/jpeg',
    bytes: 3,
    width: 800,
    height: 600,
    aiGenerated: false,
    ...extra,
  };
}

export function video(id: string, extra: Partial<MediaRef> = {}): MediaRef {
  return photo(id, { mime: 'video/mp4', durationMs: 5_000, ...extra });
}

export function filesFor(media: readonly MediaRef[]): Record<string, TestMedia> {
  const entries = media.map((ref) => [
    ref.id,
    { url: `https://media.example.org/${ref.id}`, bytes: new TextEncoder().encode(ref.id) },
  ]);
  return Object.fromEntries(entries);
}

export async function formOf(request: RecordedRequest | undefined): Promise<FormData> {
  const type = request?.headers['content-type'] ?? '';
  return new Response(request?.body, { headers: { 'content-type': type } }).formData();
}

export function bodyOf(body: string | Uint8Array | undefined): Record<string, unknown> {
  return JSON.parse(typeof body === 'string' ? body : new TextDecoder().decode(body));
}
