import { describe, expect, it } from 'vitest';
import { HttpError } from './errors.ts';
import { OAuthError, oauthFailure } from './oauth-error.ts';

async function answer(err: unknown) {
  const response = oauthFailure(err, 'req-1', false);
  if (response === null) return null;
  return {
    status: response.status,
    body: (await response.json()) as { error: string },
    retryAfter: response.headers.get('Retry-After'),
  };
}

describe('oauthFailure', () => {
  it('answers an OAuthError with 400 and its flat error', async () => {
    const out = await answer(new OAuthError('invalid_grant', 'Spent.'));
    expect(out).toMatchObject({ status: 400, body: { error: 'invalid_grant' } });
  });

  it('keeps 503 for a full registry as temporarily_unavailable', async () => {
    const out = await answer(new HttpError('unavailable', 'Registration is full.'));
    expect(out).toMatchObject({ status: 503, body: { error: 'temporarily_unavailable' } });
  });

  it('keeps 429 and Retry-After for rate_limited', async () => {
    const err = new HttpError('rate_limited', 'Slow down.', { retryAfterSeconds: 7 });
    const out = await answer(err);
    expect(out).toMatchObject({ status: 429, body: { error: 'rate_limited' }, retryAfter: '7' });
  });

  it.each(['invalid_request', 'unsupported_media_type'] as const)(
    'answers %s as a 400 invalid_request',
    async (code) => {
      const out = await answer(new HttpError(code, 'Bad body.'));
      expect(out).toMatchObject({ status: 400, body: { error: 'invalid_request' } });
    },
  );

  it('leaves other errors to the normal error shape', async () => {
    expect(await answer(new HttpError('forbidden', 'No.'))).toBeNull();
    expect(await answer(new Error('boom'))).toBeNull();
  });
});
