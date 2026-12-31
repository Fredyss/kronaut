import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError, authLogin, createApiClient, isReachable } from './index.ts';

describe('createApiClient', () => {
  it('sends same-origin credentials and maps an error body to ApiError', async () => {
    const seen: Request[] = [];
    const client = createApiClient({
      baseUrl: 'http://kronaut.test',
      fetch: async (input) => {
        seen.push(input as Request);
        return Response.json(
          {
            error: {
              code: 'unauthenticated',
              message: 'No.',
              requestId: 'req-12345678',
              details: [{ path: 'body.email', code: 'unknown' }],
            },
          },
          { status: 401 },
        );
      },
    });

    const failure = await authLogin({ client, body: { email: 'a@b.test', password: 'x' } }).catch(
      (error: unknown) => error,
    );

    expect(seen[0]?.credentials).toBe('same-origin');
    expect(seen[0]?.url).toBe('http://kronaut.test/v1/auth/login');
    expect(failure).toBeInstanceOf(ApiRequestError);
    expect(failure).toMatchObject({
      status: 401,
      code: 'unauthenticated',
      body: {
        error: {
          code: 'unauthenticated',
          message: 'No.',
          requestId: 'req-12345678',
          details: [{ path: 'body.email', code: 'unknown' }],
        },
      },
    });
  });

  it('keeps what a refused text could hold: the limit and the character', async () => {
    const details = [
      { path: 'body.texts.headline', code: 'text_too_long', limit: 0 },
      { path: 'body.texts.text', code: 'character_missing', character: '你' },
    ];
    const client = createApiClient({
      baseUrl: 'http://kronaut.test',
      fetch: async () =>
        Response.json(
          { error: { code: 'unprocessable', message: 'No.', details } },
          { status: 422 },
        ),
    });
    const failure = await authLogin({ client, body: { email: 'a@b.test', password: 'x' } }).catch(
      (error: unknown) => error,
    );
    expect(failure).toMatchObject({ body: { error: { details } } });
  });

  it.each([
    ['7', 7],
    ['0', 0],
    ['Wed, 21 Oct 2026 07:28:00 GMT', null],
    [null, null],
  ])('reads a Retry-After of %s', async (header, seconds) => {
    const headers: Record<string, string> = header === null ? {} : { 'Retry-After': header };
    const client = createApiClient({
      baseUrl: 'http://kronaut.test',
      fetch: async () =>
        Response.json(
          { error: { code: 'unavailable', message: 'Busy.' } },
          { status: 503, headers },
        ),
    });
    const failure = await authLogin({ client, body: { email: 'a@b.test', password: 'x' } }).catch(
      (error: unknown) => error,
    );
    expect(failure).toMatchObject({ status: 503, retryAfterSeconds: seconds });
  });
});

describe('isReachable', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('asks for the head alone, and takes any answer', async () => {
    const asked = vi.fn(async () => new Response(null, { status: 503 }));
    vi.stubGlobal('fetch', asked);
    expect(await isReachable('https://media.example.test/m/a', 1000)).toBe(true);
    expect(asked).toHaveBeenCalledWith('https://media.example.test/m/a', {
      method: 'HEAD',
      mode: 'no-cors',
      signal: expect.any(AbortSignal),
    });
  });

  it('is false when the connection fails', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
    expect(await isReachable('https://media.example.test/m/a', 1000)).toBe(false);
  });

  it('is false when no answer comes in time', async () => {
    vi.stubGlobal('fetch', (_url: string, { signal }: { signal?: AbortSignal }) => {
      return new Promise((_, reject) => {
        signal?.addEventListener('abort', () => reject(signal.reason));
      });
    });
    expect(await isReachable('https://media.example.test/m/a', 1)).toBe(false);
  });
});
