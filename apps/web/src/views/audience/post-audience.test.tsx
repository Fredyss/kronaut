// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import { PostAudience } from './post-audience.tsx';
import { rightsOf } from './roles.ts';

afterEach(cleanup);

const place = (id: string, extra: object = {}) => ({
  destinationId: id,
  accountId: `acct_${id}`,
  provider: 'instagram',
  accountLabel: `Studio ${id}`,
  accountHandle: 'studio',
  url: `https://www.instagram.com/p/${id}/`,
  publishedAt: '2026-12-29T09:00:00.000Z',
  lastReadAt: '2026-12-30T10:00:00.000Z',
  reading: 'on',
  more: false,
  post: { id: 'post_1', excerpt: 'Winter sale', thumbnail: null },
  ...extra,
});

const comment = (id: string, destinationId: string) => ({
  id,
  version: 1,
  state: 'new',
  changed: false,
  destinationId,
  authorName: 'jana',
  text: `Text of ${id}`,
  writtenAt: '2026-12-30T09:00:00.000Z',
  under: null,
  warnings: null,
  answers: [],
});

interface Page {
  readonly items: readonly object[];
  readonly posts: readonly object[];
  readonly nextCursor: string | null;
}

function mount(pages: Readonly<Record<string, Page>>) {
  const asked: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const { searchParams } = new URL((input as Request).url);
      asked.push(searchParams.get('post') ?? '');
      const page = pages[searchParams.get('cursor') ?? 'first'];
      if (page !== undefined) return Response.json(page);
      return Response.json({ error: { code: 'internal', message: '' } }, { status: 500 });
    },
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { container } = render(
    <ApiClientContext.Provider value={client}>
      <QueryClientProvider client={queryClient}>
        <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
          <PostAudience workspaceId="ws_1" postId="post_1" rights={rightsOf('owner')} />
        </LocaleContext.Provider>
      </QueryClientProvider>
    </ApiClientContext.Provider>,
  );
  return { asked, container };
}

describe('comments on a post page', () => {
  it('puts each comment under the channel it was written on, over all pages', async () => {
    const posts = [place('a'), place('b')];
    const { asked } = mount({
      first: { items: [comment('one', 'a')], posts, nextCursor: 'next' },
      next: { items: [comment('two', 'b')], posts, nextCursor: null },
    });
    await screen.findByText('Text of one');
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    const second = await screen.findByText('Text of two');
    expect(second.closest('section')?.textContent).toContain('Studio b');
    expect(second.closest('section')?.textContent).not.toContain('Text of one');
    expect(asked).toEqual(['post_1', 'post_1']);
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull();
  });

  it('says that there are no comments only once a read has finished', async () => {
    const posts = [place('a'), place('b', { lastReadAt: null })];
    mount({ first: { items: [], posts, nextCursor: null } });
    expect(await screen.findAllByText('There are no comments to show.')).toHaveLength(1);
    expect(screen.getByText(/Not checked yet/)).toBeTruthy();
  });

  it('says that there are no comments only once every page is loaded', async () => {
    const posts = [place('a'), place('b')];
    mount({
      first: { items: [comment('one', 'a')], posts, nextCursor: 'next' },
      next: { items: [comment('two', 'a')], posts, nextCursor: null },
    });
    await screen.findByText('Text of one');
    expect(screen.queryByText('There are no comments to show.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    const none = await screen.findByText('There are no comments to show.');
    expect(none.closest('section')?.textContent).toContain('Studio b');
  });

  it('says when the network holds more comments than Kronaut shows', async () => {
    const posts = [place('a', { more: true })];
    mount({ first: { items: [], posts, nextCursor: null } });
    expect(await screen.findByText(/The rest is on Instagram/)).toBeTruthy();
    expect(screen.queryByText('There are no comments to show.')).toBeNull();
  });

  it.each([
    ['ended', /for 30 days after a post goes live/],
    ['post_gone', 'This post is no longer on Instagram.'],
    ['reconnect', 'Connect Studio a again so that Kronaut can read its comments.'],
  ])('says why comments are no longer read: %s', async (reading, text) => {
    mount({ first: { items: [], posts: [place('a', { reading })], nextCursor: null } });
    expect(await screen.findByText(text)).toBeTruthy();
    expect(screen.queryByText('There are no comments to show.')).toBeNull();
  });

  it('shows nothing for a post on no network whose comments Kronaut reads', async () => {
    const { asked, container } = mount({ first: { items: [], posts: [], nextCursor: null } });
    await expect.poll(() => asked.length).toBe(1);
    expect(container.textContent).toBe('');
  });

  it('says so when the comments can’t be loaded', async () => {
    mount({});
    expect((await screen.findByRole('alert')).textContent).toContain('could not be loaded');
  });
});
