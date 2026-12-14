// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import { type PostComment, threads } from './comment-queries.ts';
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

function mount(role: string, rows: PostComment[], status = 201) {
  const live = [...rows];
  const sent: unknown[] = [];
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    if (new URL(request.url).pathname !== PATH) return new Response(null, { status: 404 });
    if (request.method === 'GET') return Response.json({ items: live, nextCursor: null });
    const body = (await request.json()) as { body: string; parentId?: string };
    sent.push(body);
    if (status !== 201) return Response.json({ code: 'internal' }, { status });
    const created = comment(`c${live.length + 1}`, {
      body: body.body,
      parentId: body.parentId ?? null,
    });
    live.push(created);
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
    await waitFor(() => expect(sent).toEqual([{ body: 'Fixed it', parentId: 'a' }]));
    expect(await within(thread).findByText('Fixed it')).toBeTruthy();
    expect(within(thread).queryByLabelText('Your reply')).toBeNull();
  });

  it('keeps the text and says so when a comment is not sent', async () => {
    mount('client', [], 500);
    await screen.findByText('No comments yet.');
    const field = screen.getByLabelText('Add a comment') as HTMLTextAreaElement;
    fireEvent.change(field, { target: { value: 'Looks good' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    expect((await screen.findByRole('alert')).textContent).toBe(
      "Your comment wasn't sent. Try again.",
    );
    expect(field.value).toBe('Looks good');
  });

  it('lets a viewer read but not write', async () => {
    mount('viewer', [comment('a')]);
    await screen.findByText('body a');
    expect(screen.queryByLabelText('Add a comment')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reply' })).toBeNull();
  });
});
