import { createApiClient } from '@kronaut/sdk';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { holdRequests, resendCrossedRequests } from './resend.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function setup(statuses: readonly number[], signedInAs: () => string | undefined = () => 'usr_1') {
  const sent: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const status = statuses[sent.length] ?? 500;
      sent.push(`${request.method} ${new URL(request.url).pathname} ${await request.text()}`);
      return Response.json({}, { status });
    },
  });
  resendCrossedRequests(client, signedInAs);
  const post = async (url: string, options: object = { body: { a: 1 } }) => {
    const answer = client
      .post({ url, headers: { 'Content-Type': 'application/json' }, ...options })
      .then(
        () => 200,
        (error: { status: number }) => error.status,
      );
    await vi.runAllTimersAsync();
    return await answer;
  };
  const get = async (url: string) => {
    const answer = client.get({ url }).then(() => 200);
    await vi.runAllTimersAsync();
    return await answer;
  };
  return { sent, post, get };
}

describe('a request that crosses a new session cookie', () => {
  it('is sent once more with the same body', async () => {
    const { sent, post } = setup([401, 200]);
    expect(await post('/v1/posts')).toBe(200);
    expect(sent).toEqual(['POST /v1/posts {"a":1}', 'POST /v1/posts {"a":1}']);
  });

  it('is refused for good when the session has ended', async () => {
    const { sent, post } = setup([401, 401, 200]);
    expect(await post('/v1/posts')).toBe(401);
    expect(sent).toHaveLength(2);
  });

  it.each(['logout', 'passkey-proof/options'])(
    'is sent again where a 401 is no wrong password: %s',
    async (path) => {
      const { sent, post } = setup([401, 200]);
      expect(await post(`/v1/auth/${path}`)).toBe(200);
      expect(sent).toHaveLength(2);
    },
  );

  it.each([403, 409, 500])('is not sent again after a %i', async (status) => {
    const { sent, post } = setup([status, 200]);
    expect(await post('/v1/posts')).toBe(status);
    expect(sent).toHaveLength(1);
  });

  it.each(['login', 'reauthenticate', 'password/change'])(
    'is not sent again when it proves who the person is: %s',
    async (path) => {
      const { sent, post } = setup([401, 200]);
      expect(await post(`/v1/auth/${path}`)).toBe(401);
      expect(sent).toHaveLength(1);
    },
  );

  it('is sent again when it only reads, also where proofs are sent', async () => {
    const { sent, get } = setup([401, 200]);
    expect(await get('/v1/auth/passkeys')).toBe(200);
    expect(sent).toHaveLength(2);
  });

  it('is not sent again when it uploads a file', async () => {
    const { sent, post } = setup([401, 200]);
    const upload = {
      body: new Blob(['x']),
      bodySerializer: null,
      headers: { 'Content-Type': 'image/png' },
    };
    expect(await post('/v1/media', upload)).toBe(401);
    expect(sent).toHaveLength(1);
  });

  it('is not sent again when nobody is signed in, or someone else by then', async () => {
    const out = setup([401, 200], () => undefined);
    expect(await out.post('/v1/posts')).toBe(401);
    expect(out.sent).toHaveLength(1);
    let asked = 0;
    const left = setup([401, 200], () => (asked++ === 0 ? 'usr_1' : 'usr_2'));
    expect(await left.post('/v1/posts')).toBe(401);
    expect(left.sent).toHaveLength(1);
  });
});

it.each([
  ['GET', '/v1/me', 'question'],
  ['PATCH', '/v1/me', 'other'],
  ['POST', '/v1/auth/login', 'session'],
  ['POST', '/v1/auth/login/passkey/options', 'session'],
  ['GET', '/v1/auth/sign-up', 'session'],
  ['POST', '/v1/auth/password', 'session'],
  ['POST', '/v1/auth/password/change', 'other'],
  ['POST', '/v1/auth/setup-link/open', 'session'],
  ['POST', '/v1/auth/setup-link', 'other'],
  ['POST', '/v1/auth/logout', 'session'],
] as const)('%s %s is held as %s', async (method, url, kind) => {
  const sent = vi.fn(async () => Response.json({}));
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch: sent });
  const mayGo = vi.fn(async () => {
    throw new Error('held');
  });
  holdRequests(client, mayGo, () => undefined);
  await client.request({ method, url }).catch(() => undefined);
  expect(mayGo).toHaveBeenCalledExactlyOnceWith(kind);
  expect(sent).not.toHaveBeenCalled();
});
