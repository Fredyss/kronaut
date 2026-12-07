import { isProviderFailure, type StepEffect } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import { scriptedHttp, TEST_NOW, testBaseContext } from '../_kit/testing.ts';
import { callApi, parseLossless } from './api.ts';
import { apiError } from './errors.ts';
import { CREATOR_URL, envelope, TOKEN, tiktokError } from './testing.ts';

const DAY_LATER = TEST_NOW.add({ hours: 24 });

function classify(status: number, code: string | undefined, effect: StepEffect = 'private') {
  return apiError({ status, headers: new Headers(), code }, effect, TEST_NOW);
}

describe('tiktok error table', () => {
  it.each([
    [400, 'invalid_param', { kind: 'permanent', code: 'invalid_param' }],
    [401, 'access_token_invalid', { kind: 'auth_expired' }],
    [401, 'scope_not_authorized', { kind: 'auth_revoked' }],
    [
      403,
      'spam_risk_too_many_posts',
      { kind: 'rate_limited', scope: 'account', resetAt: DAY_LATER },
    ],
    [
      403,
      'spam_risk_user_banned_from_posting',
      { kind: 'permanent', code: 'spam_risk_user_banned_from_posting' },
    ],
    [403, 'reached_active_user_cap', { kind: 'rate_limited', scope: 'app', resetAt: DAY_LATER }],
    [
      403,
      'unaudited_client_can_only_post_to_private_accounts',
      { kind: 'permanent', code: 'unaudited_client_can_only_post_to_private_accounts' },
    ],
    [403, 'url_ownership_unverified', { kind: 'app_config', code: 'url_ownership_unverified' }],
    [
      403,
      'privacy_level_option_mismatch',
      { kind: 'permanent', code: 'privacy_level_option_mismatch' },
    ],
    [400, 'invalid_publish_id', { kind: 'permanent', code: 'invalid_publish_id' }],
    [
      429,
      'rate_limit_exceeded',
      { kind: 'rate_limited', scope: 'account', resetAt: TEST_NOW.add({ seconds: 60 }) },
    ],
    [500, 'internal_error', { kind: 'transient', detail: '500/internal_error' }],
    [503, undefined, { kind: 'transient', detail: 'http_503' }],
    [
      200,
      'something_new',
      { kind: 'permanent', code: 'unexpected_error', detail: '200/something_new' },
    ],
  ] as const)('maps %i %s', (status, code, expected) => {
    expect(classify(status, code)).toEqual(expected);
  });

  it('maps a creator cap TikTok answers with 200, as creator_info does', () => {
    expect(classify(200, 'spam_risk_too_many_posts')).toEqual({
      kind: 'rate_limited',
      scope: 'account',
      resetAt: DAY_LATER,
    });
  });

  it('reads Retry-After on a 429', () => {
    const headers = new Headers({ 'retry-after': '17' });
    const error = apiError({ status: 429, headers, code: undefined }, 'private', TEST_NOW);
    expect(error).toEqual({
      kind: 'rate_limited',
      scope: 'account',
      resetAt: TEST_NOW.add({ seconds: 17 }),
    });
  });

  it('never claims a public step failed for sure', () => {
    expect(classify(403, 'privacy_level_option_mismatch', 'public')).toEqual({
      kind: 'ambiguous',
      detail: '403/privacy_level_option_mismatch',
    });
  });
});

describe('tiktok api envelope', () => {
  const schema = z.looseObject({ id: z.unknown() });

  async function call(exchange: Parameters<typeof scriptedHttp>[0][number]) {
    const http = scriptedHttp([exchange]);
    return callApi(testBaseContext(http), 'none', {
      path: '/post/publish/creator_info/query/',
      token: TOKEN,
      schema,
    }).then(
      (data) => ({ data, error: undefined }),
      (error: unknown) => {
        if (isProviderFailure(error)) return { data: undefined, error: error.error };
        throw error;
      },
    );
  }

  it('fails a 200 whose error code is not ok', async () => {
    const { error } = await call({
      method: 'POST',
      url: CREATOR_URL,
      json: envelope({}, { code: 'spam_risk_user_banned_from_posting', message: '' }),
    });
    expect(error).toEqual({ kind: 'permanent', code: 'spam_risk_user_banned_from_posting' });
  });

  it('fails a non-2xx answer by its error code', async () => {
    const { error } = await call(tiktokError(401, 'access_token_invalid', CREATOR_URL));
    expect(error).toEqual({ kind: 'auth_expired' });
  });

  it('treats an unreadable 200 as unexpected', async () => {
    const { error } = await call({ method: 'POST', url: CREATOR_URL, text: '<html>' });
    expect(error).toEqual({ kind: 'permanent', code: 'unexpected_response' });
  });

  it('keeps int64 ids exactly', async () => {
    const { data } = await call({
      method: 'POST',
      url: CREATOR_URL,
      text: '{"data":{"id":7311234567890123456},"error":{"code":"ok"}}',
    });
    expect(data).toEqual({ id: '7311234567890123456' });
    expect(parseLossless('{"a":42}')).toEqual({ a: 42 });
  });
});
