// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';

afterEach(cleanup);

const DOC = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Spring sale' }] }],
};

interface State {
  verifiedUntil: string | null;
  decision: string | null;
  comments: { id: string; body: string }[];
  cookie: boolean;
  reads: number;
  requestId: string;
  closed: boolean;
  decideFails: boolean;
}

function session(state: State) {
  return {
    inviteeName: 'Clara',
    canComment: true,
    canDecide: true,
    language: null,
    expiresAt: '2027-01-30T10:00:00Z',
    locked: false,
    verifiedUntil: state.verifiedUntil,
    postIds: ['pst_1'],
  };
}

function video(reads: number) {
  return {
    kind: 'video',
    width: null,
    height: null,
    altText: 'Shop tour',
    previewUrl: null,
    playUrl: `https://media.example.test/v.mp4?exp=${reads}`,
  };
}

function posts(state: State) {
  state.reads += 1;
  return {
    items: [
      {
        id: 'pst_1',
        scheduleLocal: '2027-01-10T09:30:00',
        scheduleTz: 'Europe/Bratislava',
        destinations: [
          {
            id: 'dst_1',
            channelName: 'Bakery',
            network: 'bluesky',
            publishType: 'post',
            state: 'draft',
            scheduledAt: null,
            items: [{ role: 'main', doc: DOC, media: [video(state.reads)] }],
          },
        ],
        approval: state.closed
          ? null
          : {
              requestId: state.requestId,
              note: `Read ${state.reads}`,
              destinationIds: ['dst_1'],
              needsConsent: false,
              creatorVoted: true,
              yourDecision: state.decision,
            },
      },
    ],
  };
}

function comment(id: string, body: string) {
  return {
    id,
    postId: 'pst_1',
    parentId: null,
    body,
    postVersion: 1,
    author: { kind: 'reviewer', name: 'Clara', userId: null, reviewLinkId: 'rvl_1' },
    verified: false,
    createdAt: '2027-01-05T10:00:00Z',
  };
}

function unauthenticated(): Response {
  return Response.json(
    { error: { code: 'unauthenticated', message: 'The review link is invalid.' } },
    { status: 401 },
  );
}

function decide(state: State, decision: string): Response {
  if (state.decideFails) {
    state.closed = true;
    return Response.json({ error: { code: 'conflict', message: 'closed' } }, { status: 409 });
  }
  state.decision = decision;
  state.closed = decision !== 'approve';
  return Response.json({ state: state.closed ? 'rejected' : 'open' });
}

function route(state: State, method: string, path: string, body: unknown): Response {
  if (path === '/v1/review/open') {
    state.cookie = (body as { token: string }).token === 'good-token';
    return state.cookie ? new Response(null, { status: 204 }) : unauthenticated();
  }
  if (!state.cookie) return unauthenticated();
  if (path === '/v1/review/session') return Response.json(session(state));
  if (path === '/v1/review/posts') return Response.json(posts(state));
  if (path === '/v1/review/code') return new Response(null, { status: 204 });
  if (path === '/v1/review/code/verify') {
    if ((body as { code: string }).code !== '123456') {
      return Response.json(
        {
          error: {
            code: 'unprocessable',
            message: 'x',
            details: [{ path: 'body.code', code: 'invalid' }],
          },
        },
        { status: 422 },
      );
    }
    state.verifiedUntil = new Date(Date.now() + 3_600_000).toISOString();
    return new Response(null, { status: 204 });
  }
  if (path === `/v1/review/approval-requests/${state.requestId}/decisions`) {
    return decide(state, (body as { decision: string }).decision);
  }
  if (path === '/v1/review/posts/pst_1/comments' && method === 'POST') {
    const created = comment(`cmt_${state.comments.length + 1}`, (body as { body: string }).body);
    state.comments.push(created);
    return Response.json(created, { status: 201 });
  }
  if (path === '/v1/review/posts/pst_1/comments') {
    return Response.json({ items: state.comments, nextCursor: null });
  }
  return Response.json({ error: { code: 'not_found', message: path } }, { status: 404 });
}

function start(entry: string) {
  const state: State = {
    verifiedUntil: null,
    decision: null,
    comments: [],
    cookie: false,
    reads: 0,
    requestId: 'apr_1',
    closed: false,
    decideFails: false,
  };
  const calls: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const path = new URL(request.url).pathname;
      calls.push(`${request.method} ${path}`);
      const text = await request.text();
      return route(state, request.method, path, text === '' ? undefined : JSON.parse(text));
    },
  });
  const history = createMemoryHistory({ initialEntries: [entry] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { router, calls, queryClient, state };
}

async function verify(): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: 'Email me a code' }));
  fireEvent.change(await screen.findByLabelText('Code from the email'), {
    target: { value: '123456' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
  await screen.findByText(/You can approve or reject until/);
}

describe('the review page', () => {
  it('trades the token for a cookie, drops it from the URL and shows the post', async () => {
    const { router, calls } = start('/review#good-token');

    await screen.findByText('Spring sale');
    expect(router.state.location.hash).toBe('');
    expect(calls[0]).toBe('POST /v1/review/open');
    expect(screen.getByText('Bakery')).toBeDefined();
    expect(screen.getByText(/Europe\/Bratislava/)).toBeDefined();
    expect(screen.getByText(/already approved this post/)).toBeDefined();
    expect(screen.getByRole('button', { name: 'Approve' }).hasAttribute('disabled')).toBe(true);
  });

  it('says the link no longer works when the token is refused', async () => {
    start('/review#revoked-token');
    await screen.findByText("This review link doesn't work");
  });

  it('asks for the emailed code before deciding, then records the decision', async () => {
    start('/review#good-token');
    fireEvent.click(await screen.findByRole('button', { name: 'Email me a code' }));
    const code = await screen.findByLabelText('Code from the email');

    fireEvent.change(code, { target: { value: '000000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await screen.findByText(/That code is wrong/);

    fireEvent.change(code, { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await screen.findByText(/You can approve or reject until/);

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await screen.findByText('You approved this post.');
  });

  it('still says what the reviewer chose once a rejection closes the request', async () => {
    start('/review#good-token');
    await verify();
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await screen.findByText('You rejected this post.');
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  });

  it('keeps a playing video on its URL when the posts are read again', async () => {
    const { queryClient } = start('/review#good-token');
    const player = (await screen.findByLabelText('Shop tour')) as HTMLVideoElement;
    const first = player.getAttribute('src');
    Object.defineProperty(player, 'paused', { value: false, configurable: true });

    await act(() => queryClient.refetchQueries({ queryKey: ['review', 'posts'] }));
    await screen.findByText(/Read 2/);
    const after = screen.getByLabelText('Shop tour');
    expect(after).toBe(player);
    expect(after.getAttribute('src')).toBe(first);
  });

  it('moves a paused video to the newest URL at the same position', async () => {
    const { queryClient } = start('/review#good-token');
    const player = (await screen.findByLabelText('Shop tour')) as HTMLVideoElement;
    Object.defineProperty(player, 'paused', { value: false, configurable: true });
    await act(() => queryClient.refetchQueries({ queryKey: ['review', 'posts'] }));
    await screen.findByText(/Read 2/);

    player.currentTime = 42;
    fireEvent.pause(player);
    expect(player.getAttribute('src')).toContain('exp=2');
    fireEvent.loadedMetadata(player);
    expect(player.currentTime).toBe(42);
  });

  it('reads the posts again when the video URL fails, and plays the new one', async () => {
    start('/review#good-token');
    const player = (await screen.findByLabelText('Shop tour')) as HTMLVideoElement;
    fireEvent.error(player);
    await screen.findByText(/Read 2/);
    expect(player.getAttribute('src')).toContain('exp=2');
  });

  it('keeps a refused decision on screen after the request closes', async () => {
    const { state } = start('/review#good-token');
    await verify();
    state.decideFails = true;
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await screen.findByText('This request is already closed or decided.');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull());
    expect(screen.getByText('This request is already closed or decided.')).toBeDefined();
  });

  it('keeps the confirmation across a language switch', async () => {
    start('/review#good-token');
    await verify();
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await screen.findByText('You rejected this post.');
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'sk' } });
    await screen.findByText('Tento príspevok ste zamietli.');
  });

  it('forgets an earlier choice once a new request opens on the post', async () => {
    const { queryClient, state } = start('/review#good-token');
    await verify();
    fireEvent.click(screen.getByRole('button', { name: 'Ask for changes' }));
    await screen.findByText('You asked for changes to this post.');

    Object.assign(state, { requestId: 'apr_2', decision: null, closed: false });
    await act(() => queryClient.refetchQueries({ queryKey: ['review', 'posts'] }));
    await screen.findByRole('button', { name: 'Reject' });
    state.closed = true;
    await act(() => queryClient.refetchQueries({ queryKey: ['review', 'posts'] }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull());
    expect(screen.queryByText('You asked for changes to this post.')).toBeNull();
  });

  it('sends a comment and lists it under the post', async () => {
    start('/review#good-token');
    const field = await screen.findByLabelText('Add a comment');
    fireEvent.change(field, { target: { value: 'Swap the photo, please' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    await screen.findByText('Swap the photo, please');
  });
});
