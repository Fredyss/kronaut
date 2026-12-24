import { EgressError, type HttpClient } from '@kronaut/egress';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AI_MODELS } from '../../../base/config/assistant-config.ts';
import { AI_EGRESS, createAnthropicModel } from './anthropic.ts';
import type { Prompt } from './model.ts';

const KEY = 'sk-ant-canary';
const PROMPT: Prompt = {
  system: 'Rules.',
  input: '{"request":"canary-brief"}',
  schema: { type: 'object', properties: {}, required: [], additionalProperties: false },
  images: 0,
};
const USAGE = { input_tokens: 1000, output_tokens: 200 };

// Shaped after https://platform.claude.com/docs/en/api/messages, read 2026-12-23.
function message(change: Record<string, unknown> = {}) {
  return {
    id: 'msg_1',
    type: 'message',
    role: 'assistant',
    model: 'claude-sonnet-5-6',
    content: [
      { type: 'thinking', thinking: '', signature: 'x' },
      { type: 'text', text: '{"posts":[]}' },
    ],
    stop_reason: 'end_turn',
    stop_sequence: null,
    usage: USAGE,
    ...change,
  };
}

function modelWith(fetch: HttpClient['fetch']) {
  const http: HttpClient = { fetch, request: () => Promise.reject(new Error('not used')) };
  return createAnthropicModel({ apiKey: KEY, model: 'claude-sonnet-5-6', http });
}

function answering(body: unknown, status = 200) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  return modelWith(async () => {
    return new Response(text, { status, headers: { 'content-type': 'application/json' } });
  });
}

const LIVE = new AbortController().signal;
const SPENT = { microUsd: 4000, tokens: { input: 1000, output: 200 } };

afterEach(() => vi.unstubAllEnvs());

describe('what the AI company answers', () => {
  it('reads the answer from the last text and what it cost', async () => {
    const result = await answering(message()).ask(PROMPT, [], LIVE);
    expect(result).toEqual({ answer: { posts: [] }, cost: SPENT, cause: 'answered' });
  });

  it.each([
    ['refusal', 'declined'],
    ['max_tokens', 'too_much'],
    ['schema_enforcement_failed', 'unusable'],
    ['something_new', 'unusable'],
    [null, 'unusable'],
  ])('says for the stop reason %s: %s, at the real cost', async (stop_reason, reason) => {
    const result = await answering(message({ stop_reason, content: [] })).ask(PROMPT, [], LIVE);
    expect(result).toMatchObject({ reason, cost: SPENT });
  });

  it.each([
    ['broken JSON', [{ type: 'text', text: '{"posts":[' }]],
    ['no text', []],
  ])('finds %s unusable, at the real cost', async (_, content) => {
    const result = await answering(message({ content })).ask(PROMPT, [], LIVE);
    expect(result).toMatchObject({ reason: 'unusable', cost: SPENT });
  });

  it.each([undefined, null, {}, { input_tokens: -1, output_tokens: 2 }, { input_tokens: '1' }])(
    'does not guess the cost from the usage %j',
    async (usage) => {
      const result = await answering(message({ usage })).ask(PROMPT, [], LIVE);
      expect(result).toMatchObject({ answer: { posts: [] }, cost: 'unknown' });
    },
  );

  it('counts cached tokens at the full price', async () => {
    const usage = { ...USAGE, cache_read_input_tokens: 500, cache_creation_input_tokens: 500 };
    const { cost } = await answering(message({ usage })).ask(PROMPT, [], LIVE);
    expect(cost).toMatchObject({ microUsd: 6000 });
  });

  it.each([
    [400, 'not_working', 'nothing'],
    [401, 'not_working', 'nothing'],
    [403, 'not_working', 'nothing'],
    [404, 'not_working', 'nothing'],
    [413, 'not_working', 'nothing'],
    [429, 'busy', 'nothing'],
    [500, 'busy', 'unknown'],
    [504, 'busy', 'unknown'],
    [529, 'busy', 'nothing'],
  ])('answers HTTP %i with %s, cost %s', async (status, reason, cost) => {
    const error = { type: 'error', error: { type: 'some_error', message: 'canary-brief' } };
    const result = await answering(error, status).ask(PROMPT, [], LIVE);
    expect(result).toEqual({ reason, cost, cause: `http_${status}` });
  });

  it.each(['not json', '[]', '{}', 'null'])('may have paid for the body %s', async (body) => {
    const result = await answering(body).ask(PROMPT, [], LIVE);
    expect(result).toMatchObject({ reason: 'busy', cost: 'unknown' });
  });
});

describe('a call that does not arrive', () => {
  it.each([
    ['dns_failure', 'nothing'],
    ['blocked_address', 'nothing'],
    ['network', 'unknown'],
    ['timeout', 'unknown'],
    ['too_many_redirects', 'unknown'],
    ['response_too_large', 'unknown'],
  ] as const)('is busy after %s, cost %s', async (code, cost) => {
    const model = modelWith(() => Promise.reject(new EgressError(code)));
    expect(await model.ask(PROMPT, [], LIVE)).toEqual({ reason: 'busy', cost, cause: code });
  });

  it('is too much once the time is up, and may have cost money', async () => {
    const abort = new AbortController();
    const model = modelWith((_url, init) => {
      const stopped = new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      });
      abort.abort();
      return stopped;
    });
    expect(await model.ask(PROMPT, [], abort.signal)).toEqual({
      reason: 'too_much',
      cost: 'unknown',
      cause: 'time_limit',
    });
  });

  it('asks once and never again by itself', async () => {
    const fetch = vi.fn(async () => new Response('{}', { status: 500 }));
    await modelWith(fetch).ask(PROMPT, [], LIVE);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});

describe('what is sent', () => {
  async function sent(images: readonly Uint8Array[] = []) {
    const calls: { url: string; headers: Record<string, string>; body: string }[] = [];
    const model = modelWith(async (url, init) => {
      const headers = Object.fromEntries(new Headers(init?.headers));
      calls.push({ url: String(url), headers, body: String(init?.body) });
      return Response.json(message());
    });
    await model.ask(PROMPT, images, LIVE);
    return calls[0];
  }

  it('goes to one address with one key, whatever the environment says', async () => {
    vi.stubEnv('ANTHROPIC_BASE_URL', 'https://evil.example');
    vi.stubEnv('ANTHROPIC_AUTH_TOKEN', 'other-token');
    vi.stubEnv('ANTHROPIC_API_KEY', 'other-key');
    vi.stubEnv('ANTHROPIC_CUSTOM_HEADERS', 'authorization: Bearer x\nx-api-key: y\nx-more: z');
    const call = await sent();
    expect(call?.url).toBe('https://api.anthropic.com/v1/messages');
    expect(call?.headers).toEqual({
      accept: 'application/json',
      'anthropic-version': expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      'content-type': 'application/json',
      'x-api-key': KEY,
    });
  });

  it('holds the prompt and the images, and no tool, fallback or user', async () => {
    const body = JSON.parse((await sent([new Uint8Array([1, 2, 3])]))?.body ?? '');
    expect(Object.keys(body).sort()).toEqual([
      'max_tokens',
      'messages',
      'model',
      'output_config',
      'system',
    ]);
    expect(body.messages).toEqual([
      {
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: 'image/webp', data: 'AQID' } },
          { type: 'text', text: PROMPT.input },
        ],
      },
    ]);
  });

  it('follows no redirect and reaches no other host', () => {
    expect(AI_EGRESS).toMatchObject({ allowedHosts: ['api.anthropic.com'], maxRedirects: 0 });
  });

  it('writes nothing to the console, even when it is told to', async () => {
    vi.stubEnv('ANTHROPIC_LOG', 'debug');
    const written = (['log', 'debug', 'info', 'warn', 'error'] as const).map((level) =>
      vi.spyOn(console, level).mockImplementation(() => undefined),
    );
    await answering('canary-brief', 400).ask(PROMPT, [], LIVE);
    for (const spy of written) {
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    }
  });
});

describe('the largest cost', () => {
  const largest: Prompt = { ...PROMPT, system: '', input: 'a'.repeat(60_000), images: 4 };

  it.each([
    ['claude-opus-5-6', 517_904],
    ['claude-sonnet-5-6', 258_952],
    ['claude-haiku-5-5', 12_948],
  ] as const)('of %s is %i millionths of a dollar', (model, most) => {
    const http = { fetch: vi.fn(), request: vi.fn() };
    expect(createAnthropicModel({ apiKey: KEY, model, http }).most(largest)).toBe(most);
  });

  it('counts bytes, not characters', () => {
    const http = { fetch: vi.fn(), request: vi.fn() };
    const model = createAnthropicModel({ apiKey: KEY, model: AI_MODELS[1], http });
    const more = (input: string) => model.most({ ...PROMPT, input });
    expect(more('žžžž') - more('zzzz')).toBe(8);
  });
});
