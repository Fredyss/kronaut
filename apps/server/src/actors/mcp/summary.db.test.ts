import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Auth, call, errorOf, insertGrant, owner, SYSTEM } from '../../flow/posts/testing.ts';
import {
  hoursAfter,
  type Published,
  publishOne,
  pullAt,
  replies,
  startAnalytics,
  stopAnalytics,
} from '../../records/analytics/testing.ts';
import { join, newGroup } from '../../steps/groups/testing.ts';
import { callTool, codeOf, detailsOf, listTools, rpc } from './testing.ts';

const TOOL = 'get_analytics_summary';
const JUNE = { from: '2026-06-01', to: '2026-06-30' };

interface TopPost {
  readonly channelId: string;
  readonly excerpt: unknown;
}

let test: TestDatabase;
let reader: Auth;
let best: Published;
let weaker: Published;

async function publishedAt(target: Published, at: Temporal.Instant): Promise<void> {
  const result = await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('post_destinations')
      .set({ published_at: new Date(at.epochMilliseconds) })
      .where('id', '=', target.destinationId)
      .executeTakeFirstOrThrow(),
  );
  expect(result.numUpdatedRows).toBe(1n);
}

beforeAll(async () => {
  test = await startTestDatabase();
  await startAnalytics(test);
  weaker = await publishOne('weaker');
  best = await publishOne('best');
  replies.set(weaker.remoteId, { likes: 1, views: null });
  replies.set(best.remoteId, { likes: 9, comments: 2, views: 100 });
  await pullAt(hoursAfter(best, 1));
  for (const post of [weaker, best]) {
    await publishedAt(post, Temporal.Instant.from('2026-06-10T12:00:00Z'));
  }
  reader = await insertGrant({ scopes: ['posts:read', 'analytics:read'] });
});

afterAll(async () => {
  await stopAnalytics();
  await test?.stop();
});

function rest(query: Record<string, string>, auth: Auth): Promise<Response> {
  return call('GET', `analytics/summary?${new URLSearchParams(query).toString()}`, auth);
}

function wrapped(body: { readonly topPosts: readonly TopPost[] }) {
  return {
    ...body,
    topPosts: body.topPosts.map((post) => ({
      ...post,
      excerpt: { untrusted: true, source: 'post', text: 'Ahoj' },
    })),
  };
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
    const { body, content } = await both(JUNE);
    expect(content).toEqual(wrapped(body));
    expect(body.topPosts[0]?.excerpt).toBe('Ahoj');
    expect(channelsOf(content)).toEqual([best.channel, weaker.channel]);
    expect(content.totals).toMatchObject({ destinations: 2, engagements: 12 });
  });

  it('passes the filters on', async () => {
    const one = await both({ ...JUNE, channel: weaker.channel });
    expect(channelsOf(one.content)).toEqual([weaker.channel]);
    const posts = await both({ ...JUNE, brand: 'none', publishType: 'post' });
    expect(channelsOf(posts.content)).toEqual([best.channel, weaker.channel]);
    const reels = await both({ ...JUNE, publishType: 'reel' });
    expect(channelsOf(reels.content)).toEqual([]);
  });

  it('works without arguments, over the last 30 days', async () => {
    const recent = await publishOne('recent');
    replies.set(recent.remoteId, { likes: 4 });
    await pullAt(hoursAfter(recent, 1));
    await publishedAt(recent, Temporal.Now.instant());
    const result = await callTool(reader, TOOL, {});
    expect(result.isError).toBeUndefined();
    expect(channelsOf(result.structuredContent)).toEqual([recent.channel]);
    const body = (await (await rest({}, reader)).json()) as { topPosts: TopPost[] };
    expect(result.structuredContent).toEqual(wrapped(body));
  });

  it('shows a restricted key only its own channels and posts', async () => {
    const restricted = await insertGrant({
      scopes: ['posts:read', 'analytics:read'],
      accounts: [weaker.channel],
    });
    const { content } = await both(JUNE, restricted);
    expect(channelsOf(content)).toEqual([weaker.channel]);
    expect(content.totals).toMatchObject({ destinations: 1, engagements: 1 });
    expect((content.channels as TopPost[]).map((channel) => channel.channelId)).toEqual([
      weaker.channel,
    ]);
    const other = await both({ ...JUNE, channel: best.channel }, restricted);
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

  it('narrows to a group for a key that may see groups, and refuses the filter to any other', async () => {
    const group = await newGroup('Weaker');
    await join(group, weaker.channel);
    const seesGroups = await insertGrant({
      scopes: ['posts:read', 'analytics:read', 'groups:read'],
    });
    const { content } = await both({ ...JUNE, group: group.id }, seesGroups);
    expect(channelsOf(content)).toEqual([weaker.channel]);
    const result = await callTool(reader, TOOL, { query: { ...JUNE, group: group.id } });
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
