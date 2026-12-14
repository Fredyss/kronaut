// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import { flatten, type PostComment, refreshDelay, threads } from './comment-queries.ts';
import { PostComments } from './post-comments.tsx';

afterEach(cleanup);

const PATH = '/v1/workspaces/ws_1/posts/post_1/comments';

function comment(id: string, extra: Partial<PostComment> = {}): PostComment {
  return {
    id,
    postId: 'post_1',
    parentId: null,
    body: `body ${id}`,
    postVersion: 1,
    author: { kind: 'member', name: 'Ada', userId: 'usr_1', reviewLinkId: null },
    verified: null,
    createdAt: '2026-12-14T09:00:00.000Z',
    ...extra,
  };
}

interface Setup {
  readonly pages?: PostComment[][];
  readonly fail?: () => Response;
}

function mount(role: string, rows: PostComment[], setup: Setup = {}) {
  const pages = setup.pages ?? [rows];
  const sent: { readonly body: unknown; readonly key: string | null }[] = [];
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    const url = new URL(request.url);
    if (url.pathname !== PATH) return new Response(null, { status: 404 });
    if (request.method === 'GET') {
      const at = Number(url.searchParams.get('cursor') ?? 0);
      const next = at + 1 < pages.length ? String(at + 1) : null;
      return Response.json({ items: pages[at], nextCursor: next });
    }
    const body = (await request.json()) as { body: string; parentId?: string };
    sent.push({ body, key: request.headers.get('Idempotency-Key') });
    if (setup.fail !== undefined) return setup.fail();
    const created = comment(`c${sent.length}`, {
      body: body.body,
      parentId: body.parentId ?? null,
    });
    pages.at(-1)?.push(created);
    return Response.json(created, { status: 201 });
  };
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={client}>
        <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
          <PostComments workspaceId="ws_1" postId="post_1" role={role} />
        </LocaleContext.Provider>
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  return { sent };
}

function failure(status: number, details: { path: string; code: string }[] = []) {
  return () => Response.json({ error: { code: 'x', message: '', details } }, { status });
}

describe('threads', () => {
  it('puts a reply to a reply under the first comment of its thread', () => {
    const grouped = threads([
      comment('a'),
      comment('b'),
      comment('c', { parentId: 'a' }),
      comment('d', { parentId: 'c' }),
    ]);
    expect(grouped.map((t) => [t.root.id, t.replies.map((r) => r.id)])).toEqual([
      ['a', ['c', 'd']],
      ['b', []],
    ]);
  });

  it('shows a reply whose parent is not loaded as its own thread', () => {
    const grouped = threads([comment('c', { parentId: 'gone' })]);
    expect(grouped.map((t) => t.root.id)).toEqual(['c']);
  });
});

describe('PostComments', () => {
  it('names a reviewer by the link name and says the code was confirmed', async () => {
    mount('owner', [
      comment('a', {
        author: { kind: 'reviewer', name: 'Bea', userId: null, reviewLinkId: 'rl_1' },
        verified: true,
      }),
      comment('b', {
        author: { kind: 'reviewer', name: null, userId: null, reviewLinkId: 'rl_2' },
      }),
      comment('c', { author: { kind: 'key', name: null, userId: null, reviewLinkId: null } }),
    ]);
    expect(await screen.findByText('Bea (reviewer)')).toBeTruthy();
    expect(screen.getByText('Email confirmed')).toBeTruthy();
    expect(screen.getByText('Reviewer')).toBeTruthy();
    expect(screen.getByText('API key')).toBeTruthy();
  });

  it('sends a reply with the comment it answers', async () => {
    const { sent } = mount('editor', [comment('a')]);
    const thread = (await screen.findByText('body a')).closest('li') as HTMLElement;
    fireEvent.click(within(thread).getByRole('button', { name: 'Reply' }));
    fireEvent.change(within(thread).getByLabelText('Your reply'), {
      target: { value: '  Fixed it  ' },
    });
    fireEvent.click(within(thread).getByRole('button', { name: 'Send reply' }));
    await waitFor(() =>
      expect(sent.map((one) => one.body)).toEqual([{ body: 'Fixed it', parentId: 'a' }]),
    );
    expect(await within(thread).findByText('Fixed it')).toBeTruthy();
    expect(within(thread).queryByLabelText('Your reply')).toBeNull();
  });

  async function sendFailing(fail: () => Response) {
    const view = mount('client', [], { fail });
    await screen.findByText('No comments yet.');
    const field = screen.getByLabelText('Add a comment') as HTMLTextAreaElement;
    fireEvent.change(field, { target: { value: 'Looks good' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    return { ...view, field };
  }

  it.each([
    [
      'the answered comment is gone',
      failure(422, [{ path: 'body.parentId', code: 'not_found' }]),
      "The comment you're answering was deleted. Send your text as a new comment instead.",
    ],
    ['the member may not comment', failure(403), 'You can no longer comment here.'],
    ['the post is gone', failure(404), "This post was deleted, so your comment wasn't sent."],
    ['anything else', failure(500), "Your comment wasn't sent. Try again."],
  ])('keeps the text and says why when %s', async (_name, fail, message) => {
    const { field } = await sendFailing(fail);
    expect((await screen.findByRole('alert')).textContent).toBe(message);
    expect(field.value).toBe('Looks good');
  });

  it('retries the same text with the same key and a new text with a new one', async () => {
    const { sent, field } = await sendFailing(failure(500));
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1]?.key).toBe(sent[0]?.key);
    expect(sent[0]?.key).toBeTruthy();
    fireEvent.change(field, { target: { value: 'Looks great' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    await waitFor(() => expect(sent).toHaveLength(3));
    expect(sent[2]?.key).not.toBe(sent[0]?.key);
  });

  it('answers the comment whose Reply was pressed, replies included', async () => {
    const { sent } = mount('editor', [comment('a'), comment('b', { parentId: 'a' })]);
    const reply = (await screen.findByText('body b')).closest('li') as HTMLElement;
    fireEvent.click(within(reply).getByRole('button', { name: 'Reply' }));
    fireEvent.change(within(reply).getByLabelText('Your reply'), { target: { value: 'Same' } });
    fireEvent.click(within(reply).getByRole('button', { name: 'Send reply' }));
    await waitFor(() =>
      expect(sent.map((one) => one.body)).toEqual([{ body: 'Same', parentId: 'b' }]),
    );
  });

  it('shows a new comment at once when its page is not loaded yet', async () => {
    mount('editor', [], { pages: [[comment('a')], [comment('b')]] });
    await screen.findByText('body a');
    fireEvent.change(screen.getByLabelText('Add a comment'), { target: { value: 'Mine' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    expect(await screen.findByText('Mine')).toBeTruthy();
    expect(screen.queryByText('body b')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show more comments' }));
    await screen.findByText('body b');
    expect(screen.getAllByText('Mine')).toHaveLength(1);
  });

  it('lets a viewer read but not write', async () => {
    mount('viewer', [comment('a')]);
    await screen.findByText('body a');
    expect(screen.queryByLabelText('Add a comment')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reply' })).toBeNull();
  });
});

describe('flatten', () => {
  it('lists a comment once, where the later page puts it', () => {
    const mine = comment('n');
    const merged = flatten([{ items: [comment('a'), mine] }, { items: [comment('b'), mine] }]);
    expect(merged.map((one) => one.id)).toEqual(['a', 'b', 'n']);
  });
});

describe('refreshDelay', () => {
  it('refreshes every 30 s while the page is visible, and not while hidden', () => {
    const state = vi.spyOn(document, 'visibilityState', 'get');
    state.mockReturnValue('visible');
    expect(refreshDelay()).toBe(30_000);
    state.mockReturnValue('hidden');
    expect(refreshDelay()).toBe(false);
    state.mockRestore();
  });
});
