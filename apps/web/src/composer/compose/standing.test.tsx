// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { COLD, channel, mount, post, warmUp } from './testing.tsx';

vi.mock('./content/editor.tsx', async () => ({
  default: (await import('./testing.tsx')).MockEditor,
}));

afterEach(cleanup);

const NOTICE =
  'Scheduled by an API key under a standing approval. If you move, unschedule or cancel it, the key can schedule it again.';
const POST_ID = 'post_01jbcdefghjkmnpqrstvwxyz01';
const POST_PATH = `/v1/workspaces/ws_1/posts/${POST_ID}`;
const LIST_PATH = '/v1/workspaces/ws_1/standing-approvals';
const REVOKE_PATH = `${LIST_PATH}/sa_1/revoke`;

const CHANNELS = [
  channel('acct_bsky', 'bluesky', 'Ada on Bluesky'),
  channel('acct_th', 'threads', 'Ada on Threads'),
];

function opened(ids: readonly (string | null)[], fields: Record<string, unknown> = {}) {
  const base = post('scheduled', 'scheduled');
  const destinations = base.destinations.map((destination, index) => ({
    ...destination,
    accountId: CHANNELS[index]?.id,
    provider: CHANNELS[index]?.provider,
    publishType: 'post',
    standingApprovalId: ids[index] ?? null,
  }));
  const text = { type: 'text', text: 'Hello' };
  const items = [
    {
      position: 0,
      role: 'main',
      doc: { type: 'doc', content: [{ type: 'paragraph', content: [text] }] },
      media: [],
    },
  ];
  return {
    ...base,
    id: POST_ID,
    seriesId: null,
    scheduleMode: 'instant',
    scheduleLocal: '2999-03-01T09:30:00',
    scheduleTz: 'Europe/Vienna',
    items,
    destinations,
    ...fields,
  };
}

const STANDING = {
  id: 'sa_1',
  channelId: 'acct_bsky',
  grantId: 'grant_1',
  grantedBy: 'usr_1',
  createdAt: '2026-12-01T08:00:00.000Z',
  windowStart: '2026-12-01T08:00:00.000Z',
  windowEnd: '2026-12-31T08:00:00.000Z',
  dailyCap: 5,
  used: 1,
  revokedAt: null,
  revokedBy: null,
};

function open(first: unknown, reloaded: unknown = first, url = `/compose?post=${POST_ID}`) {
  return mount((call, count) => {
    if (call.path === LIST_PATH && call.method === 'GET') {
      return Response.json({ items: [STANDING] });
    }
    if (call.path === REVOKE_PATH) return new Response(null, { status: 204 });
    if (call.path.endsWith('/channels')) return Response.json({ items: CHANNELS });
    if (call.path === POST_PATH && call.method === 'GET') {
      return Response.json(count === 1 ? first : reloaded);
    }
    if (call.path === '/v1/workspaces/ws_1/posts') {
      return Response.json({ items: [], truncated: false });
    }
    return undefined;
  }, url);
}

warmUp(async () => {
  open(opened([null, null]));
  await screen.findByLabelText('Text', {}, COLD);
});

describe('composer standing approval notice', () => {
  it('shows the notice in the When section, after the fieldset and before the edit notes', async () => {
    open(opened(['sa_1', null], { publishSummary: 'in_review' }));
    const note = await screen.findByText(
      'Saving changed content withdraws the open approval request.',
      {},
      COLD,
    );
    const notice = await screen.findByText(NOTICE);
    const fieldset = screen.getByRole('group', { name: 'When' });
    const section = fieldset.parentElement;
    if (section === null) throw new Error('no When section');
    expect(section.contains(notice)).toBe(true);
    expect(
      fieldset.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(fieldset.contains(notice)).toBe(false);
    expect(notice.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(
      within(section).getAllByRole('button', { name: 'Revoke standing approval' }),
    ).toHaveLength(1);
  });

  it('revokes without touching the post or its schedule, then reloads the opened post', async () => {
    const { calls, mutations } = open(opened(['sa_1', 'sa_1']), opened([null, null]));
    fireEvent.click(await screen.findByRole('button', { name: 'Revoke standing approval' }));
    const confirm = screen.getByRole('alertdialog', { name: 'Revoke this standing approval?' });
    fireEvent.click(within(confirm).getByRole('button', { name: 'Revoke' }));
    await waitFor(() =>
      expect(calls.filter((c) => c.path === POST_PATH && c.method === 'GET')).toHaveLength(2),
    );
    await waitFor(() => expect(screen.queryByText(NOTICE)).toBeNull());
    expect(mutations().map((c) => `${c.method} ${c.path}`)).toEqual([`POST ${REVOKE_PATH}`]);
  });

  it.each([
    ['an opened post with no standing approval', opened([null, null]), `/compose?post=${POST_ID}`],
    ['a new post', opened(['sa_1', 'sa_1']), '/compose'],
  ])('shows no notice for %s', async (_, first, url) => {
    const { calls } = open(first, first, url);
    await screen.findByLabelText('Text', {}, COLD);
    await screen.findByRole('group', { name: 'When' });
    expect(screen.queryByText(NOTICE)).toBeNull();
    expect(screen.queryByRole('button', { name: /Revoke standing approval/ })).toBeNull();
    expect(calls.some((c) => c.path === LIST_PATH)).toBe(false);
  });
});
