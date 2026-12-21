import { EgressError, type EgressResponse, type HttpClient } from '@kronaut/egress';
import { Temporal } from 'temporal-polyfill';
import { describe, expect, it } from 'vitest';
import {
  CLIENT_METADATA_EGRESS,
  cacheSeconds,
  DOCUMENT_CACHE_MAX_SECONDS,
  fetchClientDocument,
  isDocumentClientId,
} from './client-document.ts';

const CLIENT_ID = 'https://agent.example.test/oauth/client.json';
const REDIRECT = 'https://agent.example.test/callback';
const NOW = Temporal.Instant.from('2026-12-10T12:00:00Z');

interface Answer {
  readonly status?: number;
  readonly headers?: Record<string, string>;
  readonly body?: unknown;
  readonly error?: Error;
  readonly readError?: Error;
}

function answering(answer: Answer): { http: HttpClient; urls: string[]; discarded: () => boolean } {
  const urls: string[] = [];
  let discarded = false;
  const http: HttpClient = {
    async request(url) {
      urls.push(String(url));
      if (answer.error !== undefined) throw answer.error;
      const read = async () => {
        if (answer.readError !== undefined) throw answer.readError;
        return typeof answer.body === 'string' ? JSON.parse(answer.body) : answer.body;
      };
      const response: EgressResponse = {
        status: answer.status ?? 200,
        headers: new Headers(answer.headers ?? {}),
        url: String(url),
        redirected: false,
        bytes: () => Promise.reject(new Error('not used')),
        text: () => Promise.reject(new Error('not used')),
        json: read,
        chunks: () => {
          throw new Error('not used');
        },
        discard: () => {
          discarded = true;
        },
      };
      return response;
    },
    fetch: () => Promise.reject(new Error('not used')),
  };
  return { http, urls, discarded: () => discarded };
}

function document(overrides: Record<string, unknown> = {}) {
  return {
    client_id: CLIENT_ID,
    client_name: 'Chat agent',
    redirect_uris: [REDIRECT],
    ...overrides,
  };
}

async function failure(answer: Answer): Promise<string | null> {
  try {
    await fetchClientDocument(answering(answer).http, CLIENT_ID, NOW);
    return null;
  } catch (error) {
    return error instanceof Error && 'kind' in error ? String(error.kind) : 'other';
  }
}

describe('client ID metadata document', () => {
  it('reads the name and redirect URIs and keeps it for its max-age', async () => {
    const fake = answering({ body: document(), headers: { 'cache-control': 'max-age=600' } });
    const fetched = await fetchClientDocument(fake.http, CLIENT_ID, NOW);

    expect(fake.urls).toEqual([CLIENT_ID]);
    expect(fake.discarded()).toBe(true);
    expect(fetched).toEqual({
      clientId: CLIENT_ID,
      name: 'Chat agent',
      redirectUris: [REDIRECT],
      refetchAfter: new Date(NOW.add({ seconds: 600 }).epochMilliseconds),
    });
  });

  it("accepts Claude Code's document with its localhost and 127.0.0.1 redirects", async () => {
    // Recorded from https://claude.ai/oauth/claude-code-client-metadata on 2026-12-21.
    const clientId = 'https://claude.ai/oauth/claude-code-client-metadata';
    const recorded = {
      client_id: clientId,
      client_name: 'Claude Code',
      client_uri: 'https://claude.ai',
      redirect_uris: ['http://localhost/callback', 'http://127.0.0.1/callback'],
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      application_type: 'native',
      token_endpoint_auth_method: 'none',
    };
    const fetched = await fetchClientDocument(answering({ body: recorded }).http, clientId, NOW);

    expect(fetched.name).toBe('Claude Code');
    expect(fetched.redirectUris).toEqual(recorded.redirect_uris);
  });

  it('refuses a document whose client_id is not its own URL', async () => {
    expect(
      await failure({ body: document({ client_id: 'https://evil.example.test/c.json' }) }),
    ).toBe('invalid');
  });

  it('refuses unusable redirect URIs, a confidential client and a broken body', async () => {
    expect(
      await failure({ body: document({ redirect_uris: ['http://agent.example.test/cb'] }) }),
    ).toBe('invalid');
    expect(
      await failure({ body: document({ token_endpoint_auth_method: 'private_key_jwt' }) }),
    ).toBe('invalid');
    expect(await failure({ body: document({ client_name: 'x'.repeat(121) }) })).toBe('invalid');
    expect(await failure({ readError: new SyntaxError('bad json') })).toBe('invalid');
  });

  it('treats an oversized answer, a redirect and a non-200 as unreachable', async () => {
    expect(await failure({ readError: new EgressError('response_too_large') })).toBe('unreachable');
    expect(await failure({ error: new EgressError('too_many_redirects') })).toBe('unreachable');
    expect(await failure({ error: new EgressError('blocked_address') })).toBe('unreachable');
    expect(await failure({ status: 302, body: document() })).toBe('unreachable');
    expect(await failure({ status: 404, body: document() })).toBe('unreachable');
  });

  it('lets an unknown error through instead of calling it a bad document', async () => {
    expect(await failure({ error: new TypeError('bug') })).toBe('other');
  });

  it('fetches only https on 443, follows no redirect and bounds the time and the size', () => {
    expect(CLIENT_METADATA_EGRESS).toEqual({
      allowedHosts: 'any',
      allowedPorts: [443],
      maxResponseBytes: 64 * 1024,
      timeoutMs: 5000,
      maxRedirects: 0,
    });
  });
});

describe('cache time', () => {
  const seconds = (headers: Record<string, string>) => cacheSeconds(new Headers(headers), NOW);

  it('caps the cache at 24 hours', () => {
    expect(seconds({ 'cache-control': 'public, max-age=31536000' })).toBe(
      DOCUMENT_CACHE_MAX_SECONDS,
    );
    expect(seconds({ expires: 'Fri, 01 Jan 2100 00:00:00 GMT' })).toBe(DOCUMENT_CACHE_MAX_SECONDS);
  });

  it('subtracts the age and reads Expires when there is no max-age', () => {
    expect(seconds({ 'cache-control': 'max-age=600', age: '100' })).toBe(500);
    expect(seconds({ expires: 'Thu, 10 Dec 2026 12:10:00 GMT' })).toBe(600);
  });

  it('keeps nothing without a cache header, for no-store and no-cache, or for a past expiry', () => {
    expect(seconds({})).toBe(0);
    expect(seconds({ 'cache-control': 'no-store, max-age=600' })).toBe(0);
    expect(seconds({ 'cache-control': 'no-cache' })).toBe(0);
    expect(seconds({ expires: 'Thu, 10 Dec 2026 11:00:00 GMT' })).toBe(0);
  });
});

describe('client_id shape', () => {
  it('takes an https URL with a path as a metadata document address', () => {
    expect(isDocumentClientId(CLIENT_ID)).toBe(true);
    expect(isDocumentClientId('https://agent.example.test/')).toBe(false);
    expect(isDocumentClientId('https://agent.example.test')).toBe(false);
    expect(isDocumentClientId('http://agent.example.test/client.json')).toBe(false);
    expect(isDocumentClientId('https://user@agent.example.test/client.json')).toBe(false);
    expect(isDocumentClientId(`${CLIENT_ID}#x`)).toBe(false);
    expect(isDocumentClientId('kc_0123456789abcdef0123456789abcdef')).toBe(false);
  });
});
