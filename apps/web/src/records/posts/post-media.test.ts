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
    ['damaged', null, false, 2],
    ['stored', null, false, 1],
    ['stored', '2020-01-14T10:00:00.000Z', false, 2],
    ['stored', '2999-01-14T10:00:00.000Z', false, 1],
    ['stored', '2999-01-14T10:00:00.000Z', true, 2],
    ['stored', null, true, 1],
  ])(
    'are read for two visits when the file is %s, goes on %s and waits for publishing (%s): %i',
    async (...file) => {
      const [original, clearsOn, clearingPaused, reads] = file;
      let asked = 0;
      const client = createApiClient({
        baseUrl: 'http://kronaut.test',
        fetch: async () => {
          asked += 1;
          return Response.json({ id: 'media_1', original, clearsOn, clearingPaused });
        },
      });
      const queryClient = new QueryClient();
      const visit = () => queryClient.fetchQuery(postMediaQuery(client, 'ws_1', POST));
      await visit();
      await visit();
      expect(asked).toBe(reads);
    },
  );
});
