// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';
import { clearDrafts } from './drafts.ts';

afterEach(() => {
  cleanup();
  clearDrafts();
});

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
  decideError: Response | null;
  commentError: Response | null;
  openFailures: number;
  locked: boolean;
  assetId: string;
  policyAllows: boolean;
}

function session(state: State) {
  return {
    inviteeName: 'Clara',
    canComment: true,
    canDecide: true,
    language: null,
    expiresAt: '2027-01-30T10:00:00Z',
    locked: state.locked,
    verifiedUntil: state.verifiedUntil,
    postIds: ['pst_1'],
  };
}

function video(reads: number, assetId: string) {
  return {
    id: assetId,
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
            items: [{ role: 'main', doc: DOC, media: [video(state.reads, state.assetId)] }],
          },
        ],
        approval: state.closed
          ? null
          : {
              requestId: state.requestId,
              note: `Read ${state.reads}`,
              destinationIds: ['dst_1'],
              policyAllows: state.policyAllows,
              needsConsent: false,
              creatorVoted: true,
              yourDecision: state.decision,
              warnings: {
                complete: true,
                hiddenCharacters: 0,
                hiddenText: null,
                textDirection: false,
                links: [{ host: 'evil.example', typed: null, reasons: ['credentials'] }],
                settings: true,
              },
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

function failure(status: number, code: string, detail?: string): Response {
  const details = detail === undefined ? undefined : [{ path: 'authorization', code: detail }];
  return Response.json({ error: { code, message: 'x', details } }, { status });
}

function decide(state: State, decision: string): Response {
  if (state.decideError !== null) return state.decideError.clone();
  if (state.decideFails) {
    state.closed = true;
    return Response.json({ error: { code: 'conflict', message: 'closed' } }, { status: 409 });
  }
  state.decision = decision;
  state.closed = decision !== 'approve';
  return Response.json({ state: state.closed ? 'rejected' : 'open' });
}

function open(state: State, body: unknown): Response {
  if (state.openFailures > 0) {
    state.openFailures -= 1;
    return failure(503, 'unavailable');
  }
  state.cookie = (body as { token: string }).token === 'good-token';
  return state.cookie ? new Response(null, { status: 204 }) : unauthenticated();
}

function addComment(state: State, body: unknown): Response {
  if (state.commentError !== null) return state.commentError.clone();
  const created = comment(`cmt_${state.comments.length + 1}`, (body as { body: string }).body);
  state.comments.push(created);
  return Response.json(created, { status: 201 });
}

function route(state: State, method: string, path: string, body: unknown): Response {
  if (path === '/v1/review/open') return open(state, body);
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
    return addComment(state, body);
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
    decideError: null,
    commentError: null,
    openFailures: 0,
    locked: false,
    assetId: 'media_1',
    policyAllows: true,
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

warmUp(async () => {
  start('/review#good-token');
  await screen.findByText('Spring sale', {}, COLD);
});

describe('the review page', () => {
  it('trades the token for a cookie, drops it from the URL and shows the post', async () => {
    const { router, calls } = start('/review#good-token');

    await screen.findByText('Spring sale');
    expect(router.state.location.hash).toBe('');
    expect(calls[0]).toBe('POST /v1/review/open');
    expect(screen.getByText('Bakery')).toBeDefined();
    expect(screen.getByText(/Europe\/Bratislava/)).toBeDefined();
    expect(screen.getByText(/already approved this post/)).toBeDefined();
    expect(screen.getByRole('note').textContent).toContain('evil.example');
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

  it('plays the new video at once when the creator swaps it mid-play', async () => {
    const { queryClient, state } = start('/review#good-token');
    const player = (await screen.findByLabelText('Shop tour')) as HTMLVideoElement;
    Object.defineProperty(player, 'paused', { value: false, configurable: true });
    state.assetId = 'media_2';

    await act(() => queryClient.refetchQueries({ queryKey: ['review', 'posts'] }));
    await screen.findByText(/Read 2/);
    const after = screen.getByLabelText('Shop tour');
    expect(after).not.toBe(player);
    expect(after.getAttribute('src')).toContain('exp=2');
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

  it('asks for a new code when the confirmation ran out after the page loaded', async () => {
    const { state } = start('/review#good-token');
    await verify();
    state.decideError = failure(403, 'forbidden', 'otp_required');
    state.verifiedUntil = null;
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await screen.findByText(/Your email confirmation has expired/);
    await screen.findByRole('button', { name: 'Email me a code' });
    expect(screen.queryByText(/can no longer decide this request/)).toBeNull();
  });

  it('drops the expired-confirmation alert once the reviewer confirms again', async () => {
    const { state } = start('/review#good-token');
    await verify();
    state.decideError = failure(403, 'forbidden', 'otp_required');
    state.verifiedUntil = null;
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await screen.findByText(/Your email confirmation has expired/);
    state.decideError = null;
    await verify();
    expect(screen.queryByText(/Your email confirmation has expired/)).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Reject' }).disabled).toBe(false);
  });

  it('offers neither a code nor a decision when the approval policy keeps reviewers out', async () => {
    const { state } = start('/review#good-token');
    state.policyAllows = false;
    await screen.findByText(/hasn't turned on approving through a link/);
    expect(screen.queryByRole('button', { name: 'Email me a code' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull();
    expect(screen.queryByText(/Your approval won't add a vote/)).toBeNull();
    expect(screen.getByLabelText('Add a comment')).toBeDefined();
  });

  it('gives a consent refusal its own explanation', async () => {
    const { state } = start('/review#good-token');
    await verify();
    state.decideError = failure(403, 'forbidden', 'consent_required');
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await screen.findByText(/a team member has to confirm its settings/);
  });

  it('shows the decision the server holds, without an alert, when a decide answers 409', async () => {
    const { state } = start('/review#good-token');
    await verify();
    state.decideError = failure(409, 'conflict');
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    state.decision = 'approve';
    await screen.findByText('You approved this post.');
    expect(screen.queryByText('This request is already closed or decided.')).toBeNull();
  });

  it('does not call a key held for another request closed', async () => {
    const { state } = start('/review#good-token');
    await verify();
    state.decideError = failure(409, 'idempotency_key_reused');
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await screen.findByText("Your decision wasn't saved. Try again.");
  });

  it('points no post card at a code step once the link is locked', async () => {
    const { state } = start('/review#good-token');
    state.locked = true;
    await screen.findByText(/Too many wrong codes/);
    await screen.findByText('This link can no longer approve or reject.');
    expect(screen.queryByText(/Confirm your email above/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull();
  });

  it('offers a retry, not the dead-link message, when opening fails for another reason', async () => {
    const { state, router } = start('/review#good-token');
    state.openFailures = 1;
    await screen.findByText(/couldn't be opened right now/);
    expect(screen.queryByText("This review link doesn't work")).toBeNull();
    expect(router.state.location.hash).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByText('Spring sale');
  });

  it('keeps the link open-able after a failed open and a language switch', async () => {
    const { state } = start('/review#good-token');
    state.openFailures = 1;
    await screen.findByText(/couldn't be opened right now/);
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'sk' } });
    await screen.findByText('Spring sale');
  });

  it('keeps the code and a comment draft across a language switch', async () => {
    start('/review#good-token');
    fireEvent.click(await screen.findByRole('button', { name: 'Email me a code' }));
    fireEvent.change(await screen.findByLabelText('Code from the email'), {
      target: { value: '12345' },
    });
    fireEvent.change(screen.getByLabelText('Add a comment'), { target: { value: 'Half a thou' } });
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'sk' } });
    await screen.findByText('Komentáre');
    expect(screen.getByDisplayValue('12345')).toBeDefined();
    expect(screen.getByDisplayValue('Half a thou')).toBeDefined();
  });

  it('clears a comment draft once it is sent', async () => {
    start('/review#good-token');
    const field = (await screen.findByLabelText('Add a comment')) as HTMLTextAreaElement;
    fireEvent.change(field, { target: { value: 'Swap the photo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    await screen.findByText('Swap the photo', { selector: 'p' });
    await waitFor(() => expect(field.value).toBe(''));
  });

  it('shows the dead-link message when asking for a code finds the link ended', async () => {
    const { state } = start('/review#good-token');
    const ask = await screen.findByRole('button', { name: 'Email me a code' });
    state.cookie = false;
    fireEvent.click(ask);
    await screen.findByText("This review link doesn't work");
  });

  it('shows the dead-link message when a comment finds the link ended', async () => {
    const { state } = start('/review#good-token');
    fireEvent.change(await screen.findByLabelText('Add a comment'), { target: { value: 'Hi' } });
    state.cookie = false;
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    await screen.findByText("This review link doesn't work");
  });

  it.each([
    [403, 'forbidden', 'not_in_review_set', /no longer part of this link/],
    [403, 'forbidden', 'not_commenter', /doesn't allow comments/],
    [404, 'not_found', undefined, /no longer exists/],
    [422, 'unprocessable', undefined, /was deleted/],
    [429, 'rate_limited', undefined, /Too many comments/],
    [500, 'internal', undefined, /wasn't sent\. Try again/],
  ] as const)('explains a comment refused with %s %s %s', async (status, code, detail, text) => {
    const { state } = start('/review#good-token');
    state.commentError = failure(status, code, detail);
    fireEvent.change(await screen.findByLabelText('Add a comment'), { target: { value: 'Hi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    await screen.findByText(text);
  });
});
