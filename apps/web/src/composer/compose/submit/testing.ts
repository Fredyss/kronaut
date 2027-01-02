import { createApiClient } from '@kronaut/sdk';
import type { Post } from '../../../records/posts/queries.ts';
import type { ComposeInput, ComposeWhen } from './compose-input.ts';
import { formFingerprint } from './draft-body.ts';
import { createSubmitter } from './submit.ts';

export const POST_PATH = '/v1/workspaces/ws_1/posts/post_1';
const WHEN: ComposeWhen = { mode: 'asap' };

export interface Sent {
  readonly line: string;
  readonly body: Record<string, unknown>;
}

export type Stub = (sent: Sent) => Response | undefined;

export function opened(state: string, version = 3) {
  const destination = {
    id: 'dest_a',
    accountId: 'acct_a',
    variant: null,
    state,
    stateReason: null,
  };
  return {
    id: 'post_1',
    version,
    publishSummary: state === 'scheduled' ? 'scheduled' : 'draft',
    seriesId: null as string | null,
    destinations: [destination],
    tags: [],
  };
}

export const asPost = (value: unknown) => value as Post;

export function conflict() {
  const error = { code: 'version_conflict', message: 'changed' };
  return Response.json({ error }, { status: 409 });
}

function ended() {
  return Response.json({ error: { code: 'conflict', message: '' } }, { status: 409 });
}

export function voidedPost() {
  const post = opened('draft');
  const destinations = post.destinations.map((d) => ({ ...d, stateReason: 'approval_voided' }));
  return { ...post, destinations };
}

export const conflictOn =
  (step: string, server: unknown): Stub =>
  ({ line }) => {
    if (line.endsWith(step)) return ended();
    return line.startsWith('GET') ? Response.json(server) : undefined;
  };

export function input(text: string, extra: Partial<ComposeInput> = {}): ComposeInput {
  const paragraph = { type: 'paragraph' as const, content: [{ type: 'text' as const, text }] };
  return {
    content: {
      doc: { type: 'doc', content: [paragraph] },
      images: [{ id: 'm1', file: null, altText: '', aiGenerated: false }],
      video: null,
      replies: [],
      comment: null,
    },
    variants: [],
    destinations: [
      {
        accountId: 'acct_a',
        publishType: 'post',
        variant: null,
        settings: { reel: true },
        deliveryMode: 'reminder',
      },
    ],
    when: WHEN,
    request: null,
    tags: [],
    ...extra,
  };
}

export function stubbed(stub: Stub) {
  const sent: Sent[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (raw) => {
      const request = raw as Request;
      const text = request.method === 'GET' ? '' : await request.text();
      const path = new URL(request.url).pathname;
      const call = {
        line: `${request.method} ${path}`,
        body: (text === '' ? {} : JSON.parse(text)) as Record<string, unknown>,
      };
      sent.push(call);
      const replaced = stub(call);
      if (replaced !== undefined) return replaced;
      if (path.endsWith('/unschedule')) return Response.json(opened('draft', 4));
      if (path.endsWith('/schedule')) return Response.json(opened('scheduled', 9));
      return Response.json(opened('draft', 5));
    },
  });
  return { client, sent };
}

export function harness(state: string, stub: Stub = () => undefined, fields: object = {}) {
  const { client, sent } = stubbed(stub);
  const fingerprint = formFingerprint(input('Hello'));
  const post = asPost({ ...opened(state), ...fields });
  const submit = createSubmitter(client, 'ws_1', { post, fingerprint });
  return { sent, submit, lines: () => sent.map((call) => call.line) };
}
