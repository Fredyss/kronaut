import {
  isProviderFailure,
  ProviderFailure,
  type ProviderHttp,
  type ProviderHttpResponse,
} from '@kronaut/core';
import { describe, expect, it, vi } from 'vitest';
import * as z from 'zod';
import { type BodyFailure, bodyText, callJson, callOk, isSuccess } from './call.ts';
import { scriptedHttp, TEST_NOW, testBaseContext } from './testing.ts';

const URL_A = 'https://api.example.test/a';
const schema = z.object({ id: z.string() });

function recordingFailure() {
  return vi.fn<BodyFailure>(
    (response) =>
      new ProviderFailure({ kind: 'permanent', code: 'rejected', detail: `${response.status}` }),
  );
}

async function errorOf(promise: Promise<unknown>) {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  if (!isProviderFailure(error)) throw new Error('expected a ProviderFailure');
  return error.error;
}

function unreadable(status: number): ProviderHttp {
  const response: ProviderHttpResponse = {
    status,
    headers: new Headers(),
    url: URL_A,
    text: () => Promise.reject(new Error('reset')),
    json: () => Promise.reject(new Error('reset')),
    bytes: () => Promise.reject(new Error('reset')),
  };
  return {
    request: async () => response,
    fetch: () => Promise.reject(new Error('unused')),
  };
}

describe('isSuccess', () => {
  it('accepts 2xx only', () => {
    expect([199, 200, 204, 299, 300, 404].map(isSuccess)).toEqual([
      false,
      true,
      true,
      true,
      false,
      false,
    ]);
  });
});

describe('bodyText', () => {
  it('returns an empty string when the body cannot be read', async () => {
    expect(await bodyText({ text: () => Promise.reject(new Error('reset')) })).toBe('');
  });
});

describe('callJson', () => {
  it('sends the request and returns the parsed body', async () => {
    const http = scriptedHttp([{ method: 'POST', url: URL_A, json: { id: 'x', extra: 1 } }]);
    const failure = recordingFailure();
    const init = { method: 'POST', headers: { 'X-Test': '1' }, body: 'b' };
    const result = await callJson(
      testBaseContext(http),
      'private',
      { url: URL_A, init, schema },
      failure,
    );
    expect(result).toEqual({ id: 'x' });
    expect(http.calls[0]).toMatchObject({ headers: { 'X-Test': '1' }, body: 'b' });
    expect(failure).not.toHaveBeenCalled();
    http.assertDone();
  });

  it('hands a non-2xx response to the failure with its text, effect and time', async () => {
    const http = scriptedHttp([{ url: URL_A, status: 403, text: 'denied' }]);
    const failure = recordingFailure();
    const error = await errorOf(
      callJson(testBaseContext(http), 'public', { url: URL_A, schema }, failure),
    );
    expect(error).toEqual({ kind: 'permanent', code: 'rejected', detail: '403' });
    expect(failure).toHaveBeenCalledWith(
      expect.objectContaining({ status: 403 }),
      'denied',
      'public',
      TEST_NOW,
    );
  });

  it('passes an empty text when the error body cannot be read', async () => {
    const failure = recordingFailure();
    await errorOf(
      callJson(testBaseContext(unreadable(500)), 'none', { url: URL_A, schema }, failure),
    );
    expect(failure).toHaveBeenCalledWith(expect.anything(), '', 'none', TEST_NOW);
  });

  it('reports a body that does not match the schema as an unexpected response', async () => {
    const http = scriptedHttp([{ url: URL_A, json: { id: 1 } }]);
    const ctx = testBaseContext(http);
    const failure = recordingFailure();
    expect(await errorOf(callJson(ctx, 'private', { url: URL_A, schema }, failure))).toEqual({
      kind: 'permanent',
      code: 'unexpected_response',
    });
    expect(await errorOf(callJson(ctx, 'public', { url: URL_A, schema }, failure))).toMatchObject({
      kind: 'ambiguous',
    });
  });
});

describe('callOk', () => {
  it('returns a 2xx response without reading its body', async () => {
    const http = scriptedHttp([{ method: 'PUT', url: URL_A, status: 201, headers: { etag: 'e' } }]);
    const failure = recordingFailure();
    const response = await callOk(
      testBaseContext(http),
      'private',
      { url: URL_A, init: { method: 'PUT' } },
      failure,
    );
    expect(response.headers.get('etag')).toBe('e');
    expect(failure).not.toHaveBeenCalled();
  });

  it('throws the failure for a non-2xx response', async () => {
    const http = scriptedHttp([{ url: URL_A, status: 308, text: 'moved' }]);
    const failure = recordingFailure();
    expect(await errorOf(callOk(testBaseContext(http), 'none', { url: URL_A }, failure))).toEqual({
      kind: 'permanent',
      code: 'rejected',
      detail: '308',
    });
    expect(failure).toHaveBeenCalledWith(expect.anything(), 'moved', 'none', TEST_NOW);
  });
});
