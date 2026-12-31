import { createApiClient } from '@kronaut/sdk';
import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { postMediaQuery } from './post-media.ts';

const POST = {
  items: [{ media: [{ mediaId: 'media_1' }] }],
  variants: [],
} as unknown as Parameters<typeof postMediaQuery>[2];

describe('the media of a post', () => {
  it.each([
    ['damaged', 2],
    ['stored', 1],
  ])('are read for two visits when the file is %s: %i', async (original, reads) => {
    let asked = 0;
    const client = createApiClient({
      baseUrl: 'http://kronaut.test',
      fetch: async () => {
        asked += 1;
        return Response.json({ id: 'media_1', original });
      },
    });
    const queryClient = new QueryClient();
    const visit = () => queryClient.fetchQuery(postMediaQuery(client, 'ws_1', POST));
    await visit();
    await visit();
    expect(asked).toBe(reads);
  });
});
