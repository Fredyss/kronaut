import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { render } from '@testing-library/react';
import { App, createApp } from '../../app.tsx';
import { channel } from '../../composer/compose/testing.tsx';

export const WS = '/v1/workspaces/ws_1';

export interface PageCall {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}

const ME = {
  user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
  workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
};

export function docOf(text: string) {
  return {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
  };
}

export function destinationOf(id: string, provider: string, extra: object = {}) {
  return {
    id,
    accountId: `acct_${provider}`,
    provider,
    publishType: 'post',
    deliveryMode: 'auto',
    settings: {},
    signature: null,
    signatureHeld: false,
    skipSignature: false,
    sourceGroupId: null,
    standingApprovalId: null,
    state: 'draft',
    stateReason: null,
    version: 1,
    scheduledAt: null,
    remoteUrl: null,
    publishedAt: null,
    lastErrorCode: null,
    variant: null,
    ...extra,
  };
}

export function channelOf(provider: string, extra: object = {}) {
  return { ...channel(`acct_${provider}`, provider, `Ada ${provider}`), ...extra };
}

export function waitingPost(id: string, text: string, extra: object = {}) {
  return {
    id,
    version: 4,
    title: null,
    scheduleMode: 'unscheduled',
    scheduleLocal: null,
    scheduleTz: null,
    publishSummary: 'in_review',
    seriesId: null as string | null,
    tags: [],
    items: [{ position: 0, role: 'main', doc: docOf(text), media: [] }],
    variants: [],
    destinations: [destinationOf('dest_1', 'bluesky')],
    approval: { requestId: `req_${id}`, state: 'open', postVersion: 4, resolvedAt: null },
    createdAt: '2026-10-24T07:00:00.000Z',
    updatedAt: '2026-10-24T07:00:00.000Z',
    ...extra,
  };
}

export function requestOf(id: string, extra: object = {}) {
  return {
    id: `req_${id}`,
    state: 'open',
    voidReason: null,
    note: null,
    requestedBy: { kind: 'user', id: 'usr_2' },
    isOwnRequest: false,
    requiredApprovals: 1,
    postVersion: 4,
    createdAt: '2026-10-24T07:30:00.000Z',
    resolvedAt: null,
    destinations: [],
    decisions: [],
    warnings: null,
    ...extra,
  };
}

export function listed(post: ReturnType<typeof waitingPost>, scheduleLocal: string | null) {
  const { id, version, title, scheduleMode, tags, publishSummary, updatedAt } = post;
  const { destinations } = post;
  const excerpt = post.items[0]?.doc.content[0]?.content[0]?.text ?? '';
  const times = { scheduleLocal, scheduleTz: scheduleLocal === null ? null : 'UTC' };
  const head = { id, version, title, scheduleMode, tags, publishSummary, updatedAt, destinations };
  return { ...head, ...times, excerpt, mediaCount: 0, thumbnail: null };
}

type Answers = Readonly<Record<string, unknown>>;

function answer(value: unknown): Response {
  if (value instanceof Response) return value;
  return value === undefined
    ? Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 })
    : Response.json(value);
}

export function openPage(path: string, answers: (call: PageCall) => Answers) {
  const calls: PageCall[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const raw = input as Request;
      const text = await raw.text();
      const call = {
        method: raw.method,
        path: new URL(raw.url).pathname,
        body: text === '' ? null : JSON.parse(text),
      };
      calls.push(call);
      const base: Answers = {
        '/v1/me': ME,
        [`${WS}/channels`]: { items: [channelOf('bluesky')] },
        [`${WS}/approval-policy`]: {
          workspace: null,
          brands: [],
          effective: { mode: 'required', requiredApprovals: 1, allowSelfApproval: false },
        },
      };
      return answer(await { ...base, ...answers(call) }[call.path]);
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: [path] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  return {
    router,
    queryClient,
    calls,
    writes: () => calls.filter((call) => call.method !== 'GET'),
  };
}
