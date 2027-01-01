import { randomBytes } from 'node:crypto';
import { decodePublicId, encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type Auth,
  accountA,
  call,
  db,
  errorOf,
  insertGrant,
  owner,
  ownerId,
  processingMedia,
  readyMedia,
  SYSTEM,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { FAKE_PROVIDER } from '../../steps/publish/testing.ts';
import { callTool, codeOf, detailsOf, foreignPost, listTools, rpc } from './testing.ts';

interface MediaItem {
  readonly id: string;
  readonly altText: string | null;
}

interface MediaPage {
  readonly items: readonly MediaItem[];
  readonly nextCursor: string | null;
}

const NOW = Temporal.Now.instant();
const RANGE = { from: '2026-11-10', to: '2026-11-20' };

let test: TestDatabase;
let reader: Auth;
let altMedia: string;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test, pino({ level: 'silent' }), () => NOW);
  reader = await insertGrant({ scopes: ['posts:read', 'media:read', 'analytics:read'] });
  altMedia = await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, async (trx) => {
    const { id } = await trx
      .insertInto('media_assets')
      .values({
        workspace_id: workspaceId,
        kind: 'image',
        state: 'ready',
        storage_key: randomBytes(32).toString('hex'),
        sha256: randomBytes(32),
        mime: 'image/png',
        bytes: '10',
        alt_text: 'Alt',
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return encodePublicId('media', id);
  });
  await owner.withActor(SYSTEM, async (trx) => {
    const origin = { observed_at: sql<Date>`now()`, provider: FAKE_PROVIDER, api_version: 'v1' };
    for (const [day, value] of [
      ['2026-11-01', 10],
      ['2026-11-12', 12],
      ['2026-11-15', 15],
      ['2026-11-25', 25],
    ] as const) {
      await trx
        .insertInto('account_daily_metrics')
        .values({
          workspace_id: workspaceId,
          social_account_id: decodePublicId('socialAccount', accountA) ?? '',
          day,
          metric: 'followers',
          value,
          ...origin,
        })
        .execute();
    }
  });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function wrapped({ items, nextCursor }: MediaPage) {
  return {
    items: items.map((item) => ({
      ...item,
      altText:
        item.altText === null ? null : { untrusted: true, source: 'post', text: item.altText },
    })),
    nextCursor,
  };
}

async function restMedia(query: Record<string, string>): Promise<MediaPage> {
  const response = await call('GET', `media?${new URLSearchParams(query).toString()}`, reader);
  expect(response.status).toBe(200);
  return (await response.json()) as MediaPage;
}

function metricsPath(channelId: string, query: Record<string, string>): string {
  return `channels/${channelId}/metrics?${new URLSearchParams(query).toString()}`;
}

async function unknownToolCode(auth: Auth, name: string, args: object): Promise<unknown> {
  const response = await rpc(auth, 'tools/call', { name, arguments: args });
  const body = (await response.json()) as { error?: { code: number; message: string } };
  expect(body.error?.message).toContain('Unknown tool');
  return body.error?.code;
}

describe('list_media', () => {
  it('pages the library as GET /media does, with alt text untrusted', async () => {
    const seen: string[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < 3; page += 1) {
      const query: Record<string, string> =
        cursor === null ? { limit: '1' } : { limit: '1', cursor };
      const result = await callTool(reader, 'list_media', { query });
      expect(result.isError).toBeUndefined();
      expect(result.structuredContent).toEqual(wrapped(await restMedia(query)));
      const items = result.structuredContent.items as { id: string; altText: unknown }[];
      expect(items).toHaveLength(1);
      const [item] = items;
      if (page === 0) {
        expect(item?.id).toBe(altMedia);
        expect(item?.altText).toEqual({ untrusted: true, source: 'post', text: 'Alt' });
      } else {
        expect(item?.altText).toBeNull();
      }
      seen.push(item?.id ?? '');
      cursor = result.structuredContent.nextCursor as string | null;
      expect(cursor === null).toBe(page === 2);
    }
    expect(seen.slice(1).sort()).toEqual([readyMedia, processingMedia].sort());
  });

  it('answers no items for a kind the library does not hold', async () => {
    const result = await callTool(reader, 'list_media', { query: { kind: 'video' } });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual({ items: [], nextCursor: null });
  });
});

describe('get_channel_metrics', () => {
  it('answers followers and before as GET /channels/<id>/metrics does', async () => {
    const result = await callTool(reader, 'get_channel_metrics', {
      channelId: accountA,
      query: RANGE,
    });
    expect(result.isError).toBeUndefined();
    const response = await call('GET', metricsPath(accountA, RANGE), reader);
    expect(response.status).toBe(200);
    expect(result.structuredContent).toEqual(await response.json());
    expect(result.structuredContent).toEqual({
      followers: [
        { day: '2026-11-12', value: 12 },
        { day: '2026-11-15', value: 15 },
      ],
      before: { day: '2026-11-01', value: 10 },
      bestTimes: null,
    });
  });

  it('answers a reversed range as REST does', async () => {
    const reversed = { from: '2026-01-02', to: '2026-01-01' };
    const result = await callTool(reader, 'get_channel_metrics', {
      channelId: accountA,
      query: reversed,
    });
    const response = await call('GET', metricsPath(accountA, reversed), reader);
    expect(response.status).toBe(422);
    const restError = await errorOf(response);
    expect(codeOf(result)).toBe('unprocessable');
    expect(codeOf(result)).toBe(restError.code);
    expect(detailsOf(result)).toEqual([{ path: 'query.to', code: 'range_invalid' }]);
    expect(detailsOf(result)).toEqual(restError.details);
  });

  it("TEN-01: another workspace's channel is not found", async () => {
    const { post } = await foreignPost();
    const channelId = post.destinations[0]?.accountId ?? '';
    const result = await callTool(reader, 'get_channel_metrics', { channelId, query: RANGE });
    expect(codeOf(result)).toBe('not_found');
  });
});

describe('scopes', () => {
  it('hides each tool from a key without its scope, and refuses the call', async () => {
    const noMedia = await insertGrant({ scopes: ['posts:read', 'analytics:read'] });
    const noAnalytics = await insertGrant({ scopes: ['posts:read', 'media:read'] });
    const withoutMedia = await listTools(noMedia);
    expect(withoutMedia).not.toContain('list_media');
    expect(withoutMedia).toContain('get_channel_metrics');
    const withoutAnalytics = await listTools(noAnalytics);
    expect(withoutAnalytics).not.toContain('get_channel_metrics');
    expect(withoutAnalytics).toContain('list_media');
    expect(await unknownToolCode(noMedia, 'list_media', {})).toBe(-32602);
    expect(
      await unknownToolCode(noAnalytics, 'get_channel_metrics', {
        channelId: accountA,
        query: RANGE,
      }),
    ).toBe(-32602);
  });

  it('answers the route forbidden to a restricted key', async () => {
    const restricted = await insertGrant({
      scopes: ['posts:read', 'media:read'],
      accounts: [accountA],
    });
    expect(await listTools(restricted)).toContain('list_media');
    const result = await callTool(restricted, 'list_media', {});
    expect(codeOf(result)).toBe('forbidden');
  });
});
