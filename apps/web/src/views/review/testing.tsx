import { createApiClient } from '@kronaut/sdk';
import type { QueryClient } from '@tanstack/react-query';
import { createMemoryHistory } from '@tanstack/react-router';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { App, createApp } from '../../app.tsx';

interface Link {
  readonly name?: string;
  readonly text?: string;
  readonly language?: string;
}

function docOf(text: string) {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

interface State {
  verifiedUntil: string | null;
  decision: string | null;
  comments: { id: string; body: string }[];
  cookie: boolean;
  links: Record<string, Link>;
  opened: Link;
  held: { readonly path: string; readonly until: Promise<void> } | null;
  reads: number;
  requestId: string;
  closed: boolean;
  decideFails: boolean;
  decideError: Response | null;
  commentError: Response | null;
  openFailures: number;
  failing: string | null;
  locked: boolean;
  assetId: string;
  policyAllows: boolean;
  creatorRequested: boolean;
  toleranceMin: number | null;
  another: boolean;
  hasUnseenSettings: boolean;
  covers: string[];
  oddSettings: boolean;
  lostImage: boolean;
  canDecide: boolean;
  language: string | null;
}

function session(state: State) {
  return {
    inviteeName: state.opened.name ?? 'Clara',
    canComment: true,
    canDecide: state.canDecide,
    language: state.opened.language ?? state.language,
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

function shownMedia(state: State) {
  const shown = video(state.reads, state.assetId);
  return state.lostImage ? { ...shown, kind: 'image', playUrl: null } : shown;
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
            items: [
              {
                role: 'main',
                doc: docOf(state.opened.text ?? 'Spring sale'),
                media: [shownMedia(state)],
              },
            ],
          },
        ],
        approval: state.closed
          ? null
          : {
              requestId: state.requestId,
              note: `Read ${state.reads}`,
              destinationIds: state.covers,
              policyAllows: state.policyAllows,
              toleranceMin: state.toleranceMin,
              hasUnseenSettings: state.hasUnseenSettings,
              creatorRequested: state.creatorRequested,
              needsConsent: false,
              creatorVoted: true,
              yourDecision: state.decision,
              warnings: {
                complete: true,
                hiddenCharacters: 0,
                hiddenText: null,
                textDirection: false,
                links: [{ host: 'evil.example', typed: null, reasons: ['credentials'] }],
                settings: state.oddSettings,
              },
            },
      },
    ],
  };
}

function listed(state: State) {
  const { items } = posts(state);
  if (!state.another) return { items };
  const copies = items.map((post) => ({
    ...post,
    id: 'pst_2',
    approval: post.approval && { ...post.approval, requestId: 'apr_9', policyAllows: true },
  }));
  return { items: [...items, ...copies] };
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

export function failure(status: number, code: string, detail?: string): Response {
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

// A refused link leaves the cookie of the one before in place, as the server does.
function open(state: State, body: unknown): Response {
  const { token } = body as { token: string };
  if (state.openFailures > 0) {
    state.openFailures -= 1;
    return failure(503, 'unavailable');
  }
  if (!token.startsWith('good')) return unauthenticated();
  state.cookie = true;
  state.verifiedUntil = null;
  state.opened = state.links[token] ?? {};
  return new Response(null, { status: 204 });
}

function addComment(state: State, body: unknown): Response {
  if (state.commentError !== null) return state.commentError.clone();
  const created = comment(`cmt_${state.comments.length + 1}`, (body as { body: string }).body);
  state.comments.push(created);
  return Response.json(created, { status: 201 });
}

function route(state: State, method: string, path: string, body: unknown): Response {
  if (path === '/v1/review/open') return open(state, body);
  if (path === state.failing) return failure(500, 'internal');
  if (!state.cookie) return unauthenticated();
  if (path === '/v1/review/session') return Response.json(session(state));
  if (path === '/v1/review/posts') return Response.json(listed(state));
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

export function start(entry: string) {
  const state: State = {
    verifiedUntil: null,
    decision: null,
    comments: [],
    cookie: false,
    links: {},
    opened: {},
    held: null,
    reads: 0,
    requestId: 'apr_1',
    closed: false,
    decideFails: false,
    decideError: null,
    commentError: null,
    openFailures: 0,
    failing: null,
    locked: false,
    assetId: 'media_1',
    policyAllows: true,
    creatorRequested: false,
    toleranceMin: 0,
    another: false,
    hasUnseenSettings: false,
    covers: ['dst_1'],
    oddSettings: false,
    lostImage: false,
    canDecide: true,
    language: null,
  };
  const calls: string[] = [];
  const opens: Request[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const path = new URL(request.url).pathname;
      calls.push(`${request.method} ${path}`);
      const text = await request.text();
      const body = text === '' ? undefined : JSON.parse(text);
      if (path === '/v1/review/open') opens.push(request);
      const { held } = state;
      const answer = route(state, request.method, path, body);
      if (held?.path !== path) return answer;
      state.held = null;
      await held.until;
      return answer;
    },
  });
  const history = createMemoryHistory({ initialEntries: [entry] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { router, calls, opens, queryClient, state };
}

// Without the retries, which take seven seconds before a read counts as failed.
export function startFailing(path: string) {
  const started = start('/review#good-token');
  started.state.failing = path;
  const { queries, ...rest } = started.queryClient.getDefaultOptions();
  started.queryClient.setDefaultOptions({ ...rest, queries: { ...queries, retry: false } });
  return started;
}

export function refetch(queryClient: QueryClient, part: string): Promise<void> {
  return act(() => queryClient.refetchQueries({ queryKey: ['review', part] }));
}

export async function verify(): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: 'Email me a code' }));
  fireEvent.change(await screen.findByLabelText('Code from the email'), {
    target: { value: '123456' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
  await screen.findByText(/You can approve or reject until/);
}
