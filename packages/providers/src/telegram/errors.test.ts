import { describe, expect, it } from 'vitest';
import { egressError, type ScriptedExchange, TEST_NOW } from '../_kit/testing.ts';
import {
  BOT_TOKEN,
  failure,
  filesFor,
  identify,
  methodUrl,
  photo,
  publish,
  video,
} from './testing.ts';

const SEND = 'sendMessage';

function leaked(outcome: { readonly error: unknown; readonly thrown: unknown }): string[] {
  const thrown = outcome.thrown as Error & { cause?: unknown };
  const texts = [
    JSON.stringify(outcome.error),
    String(thrown.message),
    String(thrown.stack),
    JSON.stringify(thrown),
  ];
  const hits = texts.filter((text) => text.includes(BOT_TOKEN) || text.includes('TEST_CANARY'));
  return thrown.cause === undefined ? hits : [...hits, 'cause'];
}

describe('telegram error mapping', () => {
  it.each([
    [401, 'Unauthorized', { kind: 'app_config', code: 'bot_token_invalid' }],
    [404, 'Not Found', { kind: 'app_config', code: 'bot_token_invalid' }],
    [403, 'Forbidden: bot is not a member of the channel chat', { kind: 'auth_revoked' }],
    [400, 'Bad Request: chat not found', { kind: 'auth_revoked' }],
    [
      400,
      'Bad Request: message is too long',
      { kind: 'permanent', code: 'request_rejected', detail: 'http_400' },
    ],
    [500, 'Internal Server Error', { kind: 'ambiguous', detail: 'http_500' }],
  ])('maps a %i on the send', async (status, description, expected) => {
    const outcome = await publish([failure(SEND, status, description)]);
    expect(outcome.error).toEqual(expected);
    expect(leaked(outcome)).toEqual([]);
  });

  it('passes the flood wait through as the reset time', async () => {
    const limited = failure(SEND, 429, 'Too Many Requests: retry after 7', {
      parameters: { retry_after: 7 },
    });
    const outcome = await publish([limited]);
    expect(outcome.error).toEqual({
      kind: 'rate_limited',
      scope: 'account',
      resetAt: TEST_NOW.add({ seconds: 7 }),
    });
  });

  it('treats a lost answer on the send as ambiguous and a lost lookup as transient', async () => {
    const lost: ScriptedExchange = {
      method: 'POST',
      url: methodUrl(SEND),
      error: Object.assign(egressError('network'), {
        message: `socket hang up ${methodUrl(SEND)}`,
      }),
    };
    const sent = await publish([lost]);
    expect(sent.error).toEqual({ kind: 'ambiguous', detail: 'network' });
    expect(leaked(sent)).toEqual([]);

    const looked = await identify([{ ...lost, url: methodUrl('getMe') }]);
    expect(looked.error).toEqual({ kind: 'transient', detail: 'network' });
    expect(leaked(looked)).toEqual([]);
  });

  it.each([
    ['sendPhoto', [photo('p1')]],
    ['sendVideo', [video('v1')]],
    ['sendMediaGroup', [photo('p1'), video('v1')]],
  ])('keeps the token out of a rejected and a lost %s', async (method, media) => {
    const options = { postType: 'media', item: { media }, files: filesFor(media) };
    const rejected = await publish([failure(method, 400, 'Bad Request: wrong file')], options);
    expect(rejected.error).toMatchObject({ kind: 'permanent', code: 'request_rejected' });
    expect(leaked(rejected)).toEqual([]);
    const error = Object.assign(egressError('network'), { message: `reset ${methodUrl(method)}` });
    const lost = await publish([{ method: 'POST', url: methodUrl(method), error }], options);
    expect(lost.error).toEqual({ kind: 'ambiguous', detail: 'network' });
    expect(leaked(lost)).toEqual([]);
  });

  it('refuses a token of the wrong shape before any request', async () => {
    const outcome = await identify([], '123456:bad/token');
    expect(outcome.error).toEqual({ kind: 'app_config', code: 'bot_token_invalid' });
  });
});
