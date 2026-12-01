import { isProviderFailure } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { appSecret, basicAuth, postForm, splitScopes } from './oauth-token.ts';
import { scriptedHttp, testBaseContext } from './testing.ts';

const TOKEN_URL = 'https://auth.example.test/token';

function thrown(run: () => unknown) {
  try {
    run();
  } catch (error) {
    if (isProviderFailure(error)) return error.error;
    throw error;
  }
  throw new Error('expected a ProviderFailure');
}

describe('appSecret', () => {
  it('returns a set secret', () => {
    expect(appSecret('s3cret')).toBe('s3cret');
  });

  it('reports a missing or empty secret as app config', () => {
    expect(thrown(() => appSecret(undefined))).toEqual({
      kind: 'app_config',
      code: 'client_secret_missing',
    });
    expect(thrown(() => appSecret('', 'bot_token_missing'))).toEqual({
      kind: 'app_config',
      code: 'bot_token_missing',
    });
  });
});

describe('splitScopes', () => {
  it('splits on spaces and drops empty entries', () => {
    expect(splitScopes(' a  b ')).toEqual(['a', 'b']);
    expect(splitScopes(undefined)).toEqual([]);
  });

  it('keeps a caller-given separator', () => {
    expect(splitScopes('a,b c', /[\s,]+/)).toEqual(['a', 'b', 'c']);
    expect(splitScopes('a,b c')).toEqual(['a,b', 'c']);
  });
});

describe('basicAuth', () => {
  it('encodes id and secret as UTF-8 base64', () => {
    expect(basicAuth('id', 'sé')).toBe(`Basic ${btoa('id:sÃ©')}`);
  });
});

describe('postForm', () => {
  it('posts a form body with the authorization header', async () => {
    const http = scriptedHttp([{ method: 'POST', url: TOKEN_URL, json: {} }]);
    await postForm(testBaseContext(http), TOKEN_URL, { a: '1', b: 'x y' }, 'Basic abc');
    expect(http.calls[0]).toMatchObject({
      headers: { Authorization: 'Basic abc', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'a=1&b=x+y',
    });
    http.assertDone();
  });

  it('sends no authorization header when none is given', async () => {
    const http = scriptedHttp([{ method: 'POST', url: TOKEN_URL, json: {} }]);
    await postForm(testBaseContext(http), TOKEN_URL, { a: '1' });
    expect(http.calls[0]?.headers).toEqual({
      'Content-Type': 'application/x-www-form-urlencoded',
    });
  });
});
