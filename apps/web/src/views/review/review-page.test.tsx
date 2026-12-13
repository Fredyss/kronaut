// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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

function posts(state: State) {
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
            items: [{ role: 'main', doc: DOC, media: [] }],
          },
        ],
        approval: {
          requestId: 'apr_1',
          note: null,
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
  if (path === '/v1/review/approval-requests/apr_1/decisions') {
    state.decision = (body as { decision: string }).decision;
    return Response.json({ state: 'open' });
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
  const state: State = { verifiedUntil: null, decision: null, comments: [], cookie: false };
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
  return { router, calls };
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

  it('sends a comment and lists it under the post', async () => {
    start('/review#good-token');
    const field = await screen.findByLabelText('Add a comment');
    fireEvent.change(field, { target: { value: 'Swap the photo, please' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    await screen.findByText('Swap the photo, please');
  });
});
