import { isProviderFailure, type ProviderError } from '@kronaut/core';
import { describe, expect, it } from 'vitest';
import { type ScriptedExchange, scriptedHttp, testBaseContext } from '../_kit/testing.ts';
import { instagramRuntime } from './runtime.ts';

const IG_ID = '17841400000000001';
const LOGIN_ID = '26000000000000001';
const MEDIA = '18000000000000009';
const TOKEN = 'ig-token-canary';
const FIELDS = 'id,text,timestamp,username,from,replies.limit(50){id,text,timestamp,username,from}';
const COMMENTS = ['instagram_business_basic', 'instagram_business_manage_comments'];

function read(
  http: ReturnType<typeof scriptedHttp>,
  { scopes = COMMENTS, remoteId = MEDIA }: { scopes?: string[]; remoteId?: string } = {},
) {
  if (instagramRuntime.readAudience === undefined) throw new Error('instagram reads comments');
  return instagramRuntime.readAudience(testBaseContext(http), {
    app: { clientId: '990011223344', clientSecret: 's', publicBaseUrl: 'https://k.example.org' },
    account: { providerAccountId: IG_ID, handle: 'Studio' },
    credentials: { userId: LOGIN_ID, accessToken: TOKEN, issuedAt: '2026-10-01T00:00:00Z', scopes },
    remoteId,
  });
}

function page(json: unknown, after?: string, status = 200): ScriptedExchange {
  const query = new URLSearchParams({
    fields: FIELDS,
    limit: '50',
    ...(after === undefined ? {} : { after }),
    access_token: TOKEN,
  });
  return { url: `https://graph.instagram.com/v26.0/${MEDIA}/comments?${query}`, status, json };
}

const comment = (id: string, extra: object = {}) => ({
  id,
  text: `Text ${id}`,
  timestamp: '2026-12-01T10:00:00+0000',
  username: 'jana',
  from: { id: '900', username: 'jana' },
  ...extra,
});

const numbered = (count: number, first = 1) =>
  Array.from({ length: count }, (_, index) => comment(String(first + index)));

const graphError = (code: number, subcode?: number) => ({
  error: { message: 'no', type: 'OAuthException', code, error_subcode: subcode },
});

async function failureOf(promise: Promise<unknown>): Promise<ProviderError> {
  try {
    await promise;
  } catch (error) {
    if (isProviderFailure(error)) return error.error;
    throw error;
  }
  throw new Error('expected a provider failure');
}

describe('instagram comments', () => {
  it('reads comments with the replies under them', async () => {
    const answer = comment('2', { username: 'studio', from: { id: IG_ID } });
    const http = scriptedHttp([page({ data: [comment('1', { replies: { data: [answer] } })] })]);
    const { threads, more } = await read(http);
    expect(more).toBe(false);
    expect(threads).toHaveLength(1);
    expect(threads[0]).toMatchObject({
      id: '1',
      own: false,
      authorId: '900',
      authorName: 'jana',
      text: 'Text 1',
      moreReplies: false,
      replies: [{ id: '2', own: true, authorName: 'studio' }],
    });
    expect(threads[0]?.writtenAt.toString()).toBe('2026-12-01T10:00:00Z');
  });

  it.each([
    ['the account id', { from: { id: IG_ID }, username: undefined }],
    ['the id of the login', { from: { id: LOGIN_ID }, username: undefined }],
    ['the name, however it is written', { from: undefined, username: 'STUDIO' }],
  ])('knows the channel itself by %s', async (_name, extra) => {
    const { threads } = await read(scriptedHttp([page({ data: [comment('1', extra)] })]));
    expect(threads[0]?.own).toBe(true);
  });

  it('takes a comment without an author or a text', async () => {
    const bare = { id: '1', timestamp: '2026-12-01T10:00:00+0000' };
    const { threads } = await read(scriptedHttp([page({ data: [bare] })]));
    expect(threads[0]).toMatchObject({ id: '1', own: false, text: '' });
    expect(threads[0]).not.toHaveProperty('authorName');
    expect(threads[0]).not.toHaveProperty('authorId');
  });

  it('says that a comment has more replies than it brought', async () => {
    const full = comment('100', { replies: { data: numbered(50) } });
    const further = comment('101', {
      replies: { data: numbered(1), paging: { next: 'https://graph.instagram.com/x' } },
    });
    const { threads } = await read(scriptedHttp([page({ data: [full, further] })]));
    expect(threads.map(({ moreReplies }) => moreReplies)).toEqual([true, true]);
  });

  it('follows the pages by their cursor, never by the address the network gives', async () => {
    const next = 'https://evil.example/steal';
    const http = scriptedHttp([
      page({ data: numbered(50), paging: { cursors: { after: 'c1' }, next } }),
      page({ data: numbered(1, 51) }, 'c1'),
    ]);
    const { threads, more } = await read(http);
    expect(threads).toHaveLength(51);
    expect(more).toBe(false);
  });

  it('stops after 200 comments and says that there are more', async () => {
    const full = (first: number, after: string) => ({
      data: numbered(50, first),
      paging: { cursors: { after }, next: 'https://graph.instagram.com/x' },
    });
    const http = scriptedHttp([
      page(full(1, 'a')),
      page(full(51, 'b'), 'a'),
      page(full(101, 'c'), 'b'),
      page(full(151, 'd'), 'c'),
    ]);
    const { threads, more } = await read(http);
    expect(threads).toHaveLength(200);
    expect(more).toBe(true);
  });

  it('never calls a read complete when a full page names no next one', async () => {
    const { more } = await read(scriptedHttp([page({ data: numbered(50) })]));
    expect(more).toBe(true);
  });

  it('keeps what came before a page that failed', async () => {
    const http = scriptedHttp([
      page({ data: numbered(50), paging: { cursors: { after: 'c1' } } }),
      page(graphError(2), 'c1', 500),
    ]);
    const { threads, stoppedBy } = await read(http);
    expect(threads).toHaveLength(50);
    expect(stoppedBy?.kind).toBe('transient');
  });
});

describe('instagram comments that can’t be read', () => {
  const refused = page(graphError(100, 33), undefined, 400);
  const media = (json: unknown, status = 200): ScriptedExchange => {
    const query = new URLSearchParams({ fields: 'id', access_token: TOKEN });
    return { url: `https://graph.instagram.com/v26.0/${MEDIA}?${query}`, status, json };
  };

  it('says that the post is gone only once the post itself can’t be found either', async () => {
    const gone = scriptedHttp([refused, media(graphError(100, 33), 400)]);
    expect(await failureOf(read(gone))).toEqual({ kind: 'permanent', code: 'not_found' });
    const there = scriptedHttp([refused, media({ id: MEDIA })]);
    expect(await failureOf(read(there))).toMatchObject({ code: 'comments_permission_missing' });
    const denied = scriptedHttp([refused, media(graphError(10), 403)]);
    expect(await failureOf(read(denied))).toMatchObject({ code: 'comments_permission_missing' });
    const unclear = scriptedHttp([refused, media(graphError(2), 500)]);
    expect(await failureOf(read(unclear))).toMatchObject({ kind: 'transient' });
    const other = scriptedHttp([page(graphError(100), undefined, 400)]);
    expect(await failureOf(read(other))).not.toMatchObject({ code: 'not_found' });
  });

  it.each([
    [3, undefined],
    [10, undefined],
    [10, 2207050],
    [200, undefined],
    [299, undefined],
  ])('asks for the permission after code %s with subcode %s', async (code, subcode) => {
    const http = scriptedHttp([page(graphError(code, subcode), undefined, 403)]);
    expect(await failureOf(read(http))).toMatchObject({ code: 'comments_permission_missing' });
  });

  it.each([100, 300, 2000])('takes code %s for something else', async (code) => {
    const http = scriptedHttp([page(graphError(code), undefined, 400)]);
    expect(await failureOf(read(http))).not.toMatchObject({ code: 'comments_permission_missing' });
  });

  it('asks nothing without the permission, or for an id that is none', async () => {
    const http = scriptedHttp([]);
    expect(await failureOf(read(http, { scopes: ['instagram_business_basic'] }))).toMatchObject({
      kind: 'permanent',
      code: 'comments_permission_missing',
    });
    expect(await failureOf(read(http, { remoteId: '1/../me' }))).toMatchObject({
      code: 'remote_id_invalid',
    });
  });

  it('never puts the token or a comment in the error', async () => {
    const http = scriptedHttp([page({ data: [{ id: '1', text: 'secret text', timestamp: 'x' }] })]);
    const failure = JSON.stringify(await failureOf(read(http)));
    expect(failure).not.toContain(TOKEN);
    expect(failure).not.toContain('secret text');
  });
});
