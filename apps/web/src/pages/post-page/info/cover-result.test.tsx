// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { refreshContract, writeContract } from '../../../base/api/testing.tsx';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { channelOf, destinationOf, openPage, WS, waitingPost } from '../testing.tsx';
import { useStopCover } from './cover-result.tsx';

afterEach(cleanup);

const HOUR_MS = 3_600_000;
const inMs = (ms: number) => new Date(Date.now() + ms).toISOString();
const WAITING = {
  state: 'waiting',
  reason: null,
  waitsFor: 'quota',
  maybeSet: false,
  stopping: false,
  until: inMs(HOUR_MS),
};
const STOP = `${WS}/posts/post_1/destinations/dest_1/stop-cover`;

function postOf(coverResult: object | null) {
  const live = {
    state: 'published',
    publishedAt: '2026-12-23T10:00:00.000Z',
    remoteUrl: 'https://example.test/live',
    coverResult,
  };
  return waitingPost('post_1', 'Main text', {
    publishSummary: 'published',
    approval: null,
    destinations: [destinationOf('dest_1', 'youtube', live)],
  });
}

function mount(result: object | null, { role = 'owner', after = {} } = {}) {
  let current = postOf(result);
  return openPage('/posts/post_1', (call) => {
    if (call.path === STOP) current = postOf({ ...WAITING, ...after });
    return {
      '/v1/me': {
        user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
        workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: false }],
      },
      [`${WS}/channels`]: { items: [channelOf('youtube')] },
      [`${WS}/posts/post_1`]: current,
      [STOP]: current,
    };
  });
}

const stopButton = () => screen.queryByRole('button', { name: 'Stop setting the cover' });

warmUp(async () => {
  mount(WAITING);
  await screen.findByRole('button', { name: 'Stop setting the cover' }, COLD);
});

describe('the cover of a live video', () => {
  it('shows why it waits, and stops after a question', async () => {
    const page = mount(WAITING, { after: { state: 'stopped', reason: 'person' } });
    expect(await screen.findByText(/the network's limit was used up/)).toBeDefined();
    expect(screen.getByText(/It tries until/)).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Stop setting the cover' }));
    expect(page.writes()).toEqual([]);
    const dialog = screen.getByRole('alertdialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Stop setting the cover' }));
    expect(await screen.findByText('Kronaut no longer sets the cover.')).toBeDefined();
    expect(page.writes()).toEqual([{ method: 'POST', path: STOP, body: null }]);
    await waitFor(() => expect(stopButton()).toBeNull());
  });

  it('offers no second stop while the last try finishes', async () => {
    mount({ ...WAITING, stopping: true });
    await screen.findByText('Kronaut stops after the try that is under way.');
    expect(screen.queryByText(/Last try/)).toBeNull();
    expect(stopButton()).toBeNull();
  });

  it.each([
    ['is over', -HOUR_MS],
    ['runs out while the page is open', 1500],
  ])('promises no more tries when its time %s', async (_, left) => {
    mount({ ...WAITING, until: inMs(left) });
    await screen.findByText(/^The time for setting the cover is over/, {}, { timeout: 4000 });
    expect(screen.queryByText(/It tries until|Last try/)).toBeNull();
  });

  it('offers no stop to someone who may not schedule', async () => {
    mount(WAITING, { role: 'contributor' });
    await screen.findByText(/It tries until/);
    expect(stopButton()).toBeNull();
  });

  it.each([
    [{ state: 'set' }, 'The cover is set.', null],
    [
      { state: 'not_set', reason: 'picture_refused' },
      "The cover isn't set.",
      /doesn't accept this picture/,
    ],
    [{ state: 'unclear', reason: 'restored' }, /may be missing/, /restored from a backup/],
    [{ state: 'stopped', reason: 'person', maybeSet: true }, /it may be set already/, null],
  ])('says how it ended: %o', async (result, line, why) => {
    mount({ ...WAITING, waitsFor: null, ...result });
    expect(await screen.findByText(line)).toBeDefined();
    if (why !== null) expect(screen.getByText(why)).toBeDefined();
    expect(stopButton()).toBeNull();
  });

  it('says nothing when the post has none', async () => {
    mount(null);
    await screen.findByText(/View post|View/);
    expect(screen.queryByText(/Cover:/)).toBeNull();
  });
});

const TARGET = { workspaceId: 'ws_1', postId: 'post_1', destinationId: 'dest_1' };

writeContract(() => useStopCover(TARGET).mutateAsync, { kind: 'create', input: undefined });

refreshContract(() => useStopCover(TARGET).mutateAsync, undefined, ['posts', 'ws_1']);
