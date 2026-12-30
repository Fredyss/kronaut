import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Auth, call, errorOf, insertGrant } from '../../flow/posts/testing.ts';
import {
  hoursAfter,
  type Published,
  publishOne,
  pullAt,
  replies,
  startAnalytics,
  stopAnalytics,
} from '../../records/analytics/testing.ts';
import { newGroup } from '../../steps/groups/testing.ts';
import { callTool, codeOf, detailsOf, listTools, rpc } from './testing.ts';

const TOOL = 'get_analytics_summary';
const JANUARY = { from: '2027-01-01', to: '2027-01-31' };

interface TopPost {
  readonly channelId: string;
  readonly excerpt: unknown;
}

let test: TestDatabase;
let reader: Auth;
let best: Published;
let weaker: Published;

beforeAll(async () => {
  test = await startTestDatabase();
  await startAnalytics(test);
  weaker = await publishOne('weaker');
  best = await publishOne('best');
  replies.set(weaker.remoteId, { likes: 1, views: null });
  replies.set(best.remoteId, { likes: 9, comments: 2, views: 100 });
  await pullAt(hoursAfter(best, 1));
  reader = await insertGrant({ scopes: ['posts:read', 'analytics:read'] });
});

afterAll(async () => {
  await stopAnalytics();
  await test?.stop();
});

function rest(query: Record<string, string>, auth: Auth): Promise<Response> {
  return call('GET', `analytics/summary?${new URLSearchParams(query).toString()}`, auth);
}

async function both(query: Record<string, string>, auth: Auth = reader) {
  const response = await rest(query, auth);
  expect(response.status).toBe(200);
  const body = (await response.json()) as { topPosts: TopPost[] };
  const result = await callTool(auth, TOOL, { query });
  expect(result.isError).toBeUndefined();
  return { body, content: result.structuredContent };
}

function channelsOf(content: Record<string, unknown>): string[] {
  return (content.topPosts as TopPost[]).map((post) => post.channelId);
}

describe('get_analytics_summary', () => {
  it('answers as GET /analytics/summary does, best post first, with excerpts untrusted', async () => {
    const { body, content } = await both(JANUARY);
    expect(content).toEqual({
      ...body,
      topPosts: body.topPosts.map((post) => ({
        ...post,
        excerpt: { untrusted: true, source: 'post', text: 'Ahoj' },
      })),
    });
    expect(channelsOf(content)).toEqual([best.channel, weaker.channel]);
    expect(content.totals).toMatchObject({ destinations: 2, engagements: 12 });
  });

  it('passes the filters on', async () => {
    const one = await both({ ...JANUARY, channel: weaker.channel });
    expect(channelsOf(one.content)).toEqual([weaker.channel]);
    const posts = await both({ ...JANUARY, brand: 'none', publishType: 'post' });
    expect(channelsOf(posts.content)).toEqual([best.channel, weaker.channel]);
    const reels = await both({ ...JANUARY, publishType: 'reel' });
    expect(channelsOf(reels.content)).toEqual([]);
  });

  it('works without arguments, over the last 30 days', async () => {
    const result = await callTool(reader, TOOL, {});
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual(await (await rest({}, reader)).json());
  });

  it('shows a restricted key only its own channels and posts', async () => {
    const restricted = await insertGrant({
      scopes: ['posts:read', 'analytics:read'],
      accounts: [weaker.channel],
    });
    const { content } = await both(JANUARY, restricted);
    expect(channelsOf(content)).toEqual([weaker.channel]);
    expect(content.totals).toMatchObject({ destinations: 1, engagements: 1 });
    expect((content.channels as TopPost[]).map((channel) => channel.channelId)).toEqual([
      weaker.channel,
    ]);
    const other = await both({ ...JANUARY, channel: best.channel }, restricted);
    expect(other.content).toMatchObject({ channels: [], topPosts: [] });
  });

  it('answers a reversed range as REST does', async () => {
    const reversed = { from: '2027-01-02', to: '2027-01-01' };
    const result = await callTool(reader, TOOL, { query: reversed });
    const response = await rest(reversed, reader);
    expect(response.status).toBe(422);
    const restError = await errorOf(response);
    expect(codeOf(result)).toBe(restError.code);
    expect(detailsOf(result)).toEqual([{ path: 'query.to', code: 'range_invalid' }]);
    expect(detailsOf(result)).toEqual(restError.details);
  });

  it('refuses the group filter to a key that may not see groups', async () => {
    const group = await newGroup('Hidden');
    const result = await callTool(reader, TOOL, { query: { ...JANUARY, group: group.id } });
    expect(codeOf(result)).toBe('forbidden');
  });

  it('is hidden from a key without analytics:read, and the call is refused', async () => {
    const blind = await insertGrant({ scopes: ['posts:read'] });
    expect(await listTools(blind)).not.toContain(TOOL);
    expect(await listTools(reader)).toContain(TOOL);
    const response = await rpc(blind, 'tools/call', { name: TOOL, arguments: {} });
    expect(((await response.json()) as { error?: { code: number } }).error?.code).toBe(-32602);
  });
});
