// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import { channel, MEDIA_ASSET, MEDIA_ID, post } from '../../composer/compose/testing.tsx';
import { PreviewDialog } from './preview.tsx';

afterEach(cleanup);

const DOC = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hi' }] }],
};
const COVER_ID = 'media_01jbcdefghjkmnpqrstvwxyzcc';
const MEDIA = [{ mediaId: MEDIA_ID, altText: 'A cat' }];

const POST = {
  ...post('draft', 'draft'),
  items: [{ position: 0, role: 'main', doc: DOC, media: MEDIA }],
  variants: [],
  destinations: [{ id: 'dst_1', accountId: 'acct_bsky', publishType: 'post', variant: null }],
};

function open(asset: object, cover?: object) {
  const media = MEDIA.map((one) => (cover ? { ...one, cover: { mediaId: COVER_ID } } : one));
  const items = POST.items.map((item) => ({ ...item, media }));
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (raw) => {
      const { pathname } = new URL((raw as Request).url);
      if (pathname.endsWith('/channels')) {
        return Response.json({ items: [channel('acct_bsky', 'bluesky', 'Ada')] });
      }
      if (pathname.endsWith(COVER_ID)) {
        return Response.json({ ...MEDIA_ASSET, id: COVER_ID, ...cover });
      }
      if (pathname.includes('/media/')) return Response.json({ ...MEDIA_ASSET, ...asset });
      return Response.json({ ...POST, items });
    },
  });
  render(
    <LocaleContext value={{ locale: 'en', choose: vi.fn() }}>
      <QueryClientProvider client={new QueryClient()}>
        <ApiClientContext value={client}>
          <PreviewDialog workspaceId="ws_1" postId="post_1" onClose={vi.fn()} />
        </ApiClientContext>
      </QueryClientProvider>
    </LocaleContext>,
  );
}

describe('the preview of a post', () => {
  it('shows its image', async () => {
    open({ previewUrl: 'data:,cat' });
    expect((await screen.findByAltText('A cat')).getAttribute('src')).toBe('data:,cat');
    expect(screen.queryByText('File damaged or missing')).toBeNull();
  });

  it('says that the file of its image is damaged', async () => {
    open({ previewUrl: null, original: 'damaged' });
    await screen.findByText('File damaged or missing');
    expect(screen.queryByAltText('A cat')).toBeNull();
  });

  it.each([
    ['cleared', 'Video deleted after publishing'],
    ['damaged', 'File damaged or missing'],
  ])('says that the file of its video is %s', async (original, note) => {
    open({ kind: 'video', mime: 'video/mp4', previewUrl: 'data:,poster', original });
    await screen.findByText(note);
    expect(screen.getByAltText('Video preview').getAttribute('src')).toBe('data:,poster');
  });

  it('says that the file of its cover is damaged', async () => {
    const video = { kind: 'video', mime: 'video/mp4', previewUrl: 'data:,poster' };
    open(video, { previewUrl: null, original: 'damaged' });
    expect(await screen.findAllByText('File damaged or missing')).toHaveLength(1);
  });
});
