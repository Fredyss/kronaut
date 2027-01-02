import { createApiClient } from '@kronaut/sdk';
import { dismissToast, toast } from '@kronaut/ui';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useLayoutEffect, useRef } from 'react';
import { beforeAll } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { abilitiesOf } from '../../records/channels/testing/abilities.ts';
import { postTypesOf } from '../../records/channels/testing/post-types.ts';
import { docText, textToParagraphs, toDoc } from '../../records/posts/doc.ts';
import type { PostEditorProps } from './content/editor.tsx';

export function MockEditor({ id, label, initial, revision, onChange }: PostEditorProps) {
  const box = useRef<HTMLTextAreaElement>(null);
  const shown = useRef(revision);
  useLayoutEffect(() => {
    if (shown.current === revision || box.current === null) return;
    shown.current = revision;
    box.current.value = initial === undefined ? '' : docText(initial);
  });
  return (
    <textarea
      ref={box}
      id={id}
      aria-label={label}
      defaultValue={initial === undefined ? '' : docText(initial)}
      onChange={(event) =>
        onChange(toDoc({ type: 'doc', content: textToParagraphs(event.currentTarget.value) }))
      }
    />
  );
}

export function jpeg(name: string, bytes = 4): File {
  return new File([new Uint8Array(bytes)], name, { type: 'image/jpeg' });
}

export function pickFiles(files: readonly File[]): void {
  const input = document.querySelector<HTMLInputElement>('input[type=file]');
  if (input === null) throw new Error('no file input');
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  fireEvent.change(input);
}

export function clearToasts(): void {
  const last = toast('');
  for (let id = 1; id <= last; id++) dismissToast(id);
}

const ME = {
  user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
  workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
};

const PREVIEWS: Record<string, string> = {
  bluesky: 'short-feed',
  discord: 'short-feed',
  discord_bot: 'short-feed',
  facebook: 'pro-feed',
  instagram: 'media-grid',
  linkedin: 'pro-feed',
  mastodon: 'short-feed',
  pinterest: 'media-grid',
  telegram: 'chat',
  threads: 'short-feed',
  tiktok: 'vertical-video',
  youtube: 'pro-feed',
};

const REQUIRED: Record<string, string[]> = { pinterest: ['boardId'], youtube: ['title'] };
const BOARDS = [
  { value: '9001', label: 'Garden' },
  { value: '9002', label: 'Recipes' },
];

export function channel(id: string, provider: string, displayName: string) {
  return {
    id,
    provider,
    accountKind: 'profile',
    handle: null,
    displayName,
    profileUrl: null,
    status: 'active',
    statusReason: null,
    accessExpiresAt: null,
    connectedAt: '2026-10-01T08:00:00.000Z',
    lastErrorCode: null,
    postTypes: postTypesOf(provider),
    requiredSettings: REQUIRED[provider] ?? [],
    settingOptions: provider === 'pinterest' ? { boardId: BOARDS } : {},
    preview: PREVIEWS[provider] ?? 'short-feed',
    signature: null,
    cost: null,
    needsConsent: abilitiesOf(provider).needsConsent,
    insightsAvailable: abilitiesOf(provider).insightsAvailable,
  };
}

const CHANNELS = [
  channel('acct_bsky', 'bluesky', 'Ada on Bluesky'),
  channel('acct_ig', 'instagram', 'Ada on Instagram'),
];

const GROUP = {
  id: 'grp_1',
  name: 'Launch',
  channelIds: ['acct_bsky', 'acct_ig'],
  savedTextId: null,
  channelSettings: [],
};

export const MEDIA_ID = 'media_01jbcdefghjkmnpqrstvwxyz01';

export function post(summary: string, state: string) {
  return {
    id: 'post_1',
    version: summary === 'draft' ? 1 : 2,
    title: null,
    scheduleMode: summary === 'draft' ? 'unscheduled' : 'asap',
    scheduleLocal: null,
    scheduleTz: null,
    seriesId: null,
    tags: [],
    publishSummary: summary,
    items: [{ position: 0, role: 'main', doc: {}, media: [] }],
    variants: [],
    destinations: CHANNELS.map((c, index) => ({
      id: `destination_${index}`,
      accountId: c.id,
      provider: c.provider,
      publishType: c.provider === 'bluesky' ? 'post' : 'image',
      deliveryMode: 'auto',
      variant: null,
      settings: {},
      state,
      stateReason: null,
      version: 1,
      scheduledAt: null,
      remoteUrl: null,
      publishedAt: null,
      lastErrorCode: null,
    })),
    createdAt: '2026-10-24T08:00:00.000Z',
    updatedAt: '2026-10-24T08:00:00.000Z',
  };
}

export interface Call {
  readonly method: string;
  readonly path: string;
  readonly key: string | null;
  readonly body: unknown;
}

export type Override = (call: Call, count: number) => Response | Promise<Response> | undefined;

export function policy(mode: 'none' | 'required') {
  const values = {
    mode,
    requiredApprovals: 1,
    allowSelfApproval: false,
    allowReviewerLinks: false,
    rescheduleToleranceMin: 0,
  };
  return { workspace: null, brands: [], effective: values };
}

export const MEDIA_ASSET = {
  id: MEDIA_ID,
  kind: 'image',
  mime: 'image/jpeg',
  bytes: 4,
  width: 1,
  height: 1,
  sha256: null,
  state: 'ready',
  original: 'stored',
  aiGenerated: false,
};

function defaultResponse(path: string): Response {
  if (path === '/v1/me') return Response.json(ME);
  if (path === '/v1/workspaces/ws_1/approval-policy') return Response.json(policy('none'));
  if (path === '/v1/workspaces/ws_1/channels') return Response.json({ items: CHANNELS });
  if (path === '/v1/workspaces/ws_1/media') return Response.json(MEDIA_ASSET, { status: 201 });
  if (path === '/v1/workspaces/ws_1/tags') return Response.json({ items: [] });
  if (path === '/v1/workspaces/ws_1/saved-texts') return Response.json({ items: [] });
  if (path === '/v1/workspaces/ws_1/posts') {
    return Response.json(post('draft', 'draft'), { status: 201 });
  }
  if (path === '/v1/workspaces/ws_1/posts/post_1/schedule') {
    return Response.json(post('scheduled', 'scheduled'));
  }
  if (path === '/v1/workspaces/ws_1/posts/post_1') {
    return Response.json(post('scheduled', 'scheduled'));
  }
  return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
}

async function readBody(request: Request): Promise<unknown> {
  if (request.method === 'GET') return null;
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength === 0) return null;
  if (request.headers.get('content-type')?.includes('json')) {
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  return { bytes: bytes.byteLength };
}

export function mount(
  override: Override = () => undefined,
  url = '/compose',
  history = createMemoryHistory({ initialEntries: [url] }),
) {
  const calls: Call[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const path = new URL(request.url).pathname;
      const call = {
        method: request.method,
        path,
        key: request.headers.get('Idempotency-Key'),
        body: await readBody(request),
      };
      calls.push(call);
      const replaced = override(call, calls.filter((c) => c.path === path).length);
      if (replaced !== undefined) return replaced;
      return defaultResponse(path);
    },
  });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { router, queryClient, calls, mutations: () => calls.filter((c) => c.method !== 'GET') };
}

export const withGroup: Override = ({ path }) =>
  path === '/v1/workspaces/ws_1/groups' ? Response.json({ items: [GROUP] }) : undefined;

export const COLD = { timeout: 20_000 };

// The first use of a lazy path pays its module load and React's 300 ms Suspense reveal
// throttle, which can outrun the 1 s findBy limit on a busy runner.
export function warmUp(...paths: readonly (() => Promise<unknown>)[]): void {
  beforeAll(async () => {
    for (const path of paths) {
      await path();
      cleanup();
    }
  }, 60_000);
}

export function warmComposer(): void {
  warmUp(
    async () => {
      mount();
      await screen.findByLabelText('Text', {}, COLD);
      fireEvent.click(await screen.findByRole('checkbox', { name: /Ada on Bluesky/ }, COLD));
      await screen.findByRole('article', { name: 'Ada on Bluesky' }, COLD);
      await screen.findByText(/^Bluesky 0\//, {}, COLD);
      await screen.findByRole('combobox', { name: 'Add a tag' }, COLD);
    },
    async () => {
      mount(undefined, '/posts/post_1');
      await screen.findAllByText('Scheduled', {}, COLD);
    },
  );
}
