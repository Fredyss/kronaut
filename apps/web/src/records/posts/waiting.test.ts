import { createApiClient } from '@kronaut/sdk';
import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { waitingPostsQuery } from './waiting.ts';

function post(id: string, asked: string | null, left: string | null = asked) {
  const tz = (local: string | null) => (local === null ? null : 'Europe/Bratislava');
  return {
    id,
    scheduleLocal: left,
    scheduleTz: tz(left),
    approvalRequest: { state: 'open', scheduleLocal: asked, scheduleTz: tz(asked) },
  };
}

async function read(items: readonly object[], truncated = false, brand?: string) {
  const asked: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      asked.push(new URL((input as Request).url).search);
      return Response.json({ items, truncated });
    },
  });
  const list = await new QueryClient().fetchQuery(waitingPostsQuery(client, 'ws_1', { brand }));
  return { list, asked };
}

describe('waitingPostsQuery', () => {
  it('asks the server for the posts this person can decide, and keeps their order', async () => {
    const items = [post('late', '2026-10-03T10:00:00'), post('soon', '2026-10-02T10:00:00')];
    const { list, asked } = await read(items, true, 'brand_1');
    expect(asked).toEqual(['?waiting=for_me&limit=100&brand=brand_1']);
    expect(list.items.map(({ id }) => id)).toEqual(['late', 'soon']);
    expect(list.truncated).toBe(true);
  });

  it('shows the time the request asks for, not one left from before', async () => {
    const { list } = await read([
      post('timed', '2026-10-02T10:00:00'),
      post('loose', null, '2026-09-01T10:00:00'),
    ]);
    expect(list.items).toMatchObject([
      { scheduleLocal: '2026-10-02T10:00:00', scheduleTz: 'Europe/Bratislava' },
      { scheduleLocal: null, scheduleTz: null },
    ]);
  });
});
