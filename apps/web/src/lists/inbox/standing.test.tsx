// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, mount, warmUp } from '../../composer/compose/testing.tsx';

afterEach(cleanup);

const NOTICE =
  'Scheduled by an API key under a standing approval. If you move, unschedule or cancel it, the key can schedule it again.';
const LIST_PATH = '/v1/workspaces/ws_1/standing-approvals';

function failed(id: string, standingApprovalId: string | null) {
  return {
    destinationId: id,
    version: 4,
    state: 'failed',
    reason: 'attempts_exhausted',
    postId: 'post_1',
    postVersion: 2,
    excerpt: `Hello ${id}`,
    accountId: 'acct_1',
    provider: 'bluesky',
    accountLabel: 'Ada',
    accountHandle: null,
    publishType: 'post',
    deliveryMode: 'auto',
    scheduledAt: null,
    remoteUrl: null,
    updatedAt: '2026-10-13T08:00:00.000Z',
    standingApprovalId,
  };
}

function inbox(items: unknown[], afterRevoke: unknown[] = items) {
  let revoked = false;
  return mount((call) => {
    if (call.path === '/v1/workspaces/ws_1/needs-action') {
      const shown = revoked ? afterRevoke : items;
      return Response.json({ items: shown, total: shown.length, truncated: false });
    }
    if (call.path === LIST_PATH) {
      const standing = {
        id: 'sa_1',
        channelId: 'acct_1',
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
      return Response.json({ items: revoked ? [] : [standing] });
    }
    if (call.path === `${LIST_PATH}/sa_1/revoke`) {
      revoked = true;
      return new Response(null, { status: 204 });
    }
    return undefined;
  }, '/inbox');
}

async function row(name: string): Promise<HTMLElement> {
  const li = (await screen.findByRole('link', { name }, COLD)).closest('li');
  if (li === null) throw new Error(`no row for ${name}`);
  return li;
}

const buttons = (li: HTMLElement) =>
  within(li)
    .getAllByRole('button')
    .map((button) => button.textContent);

warmUp(async () => {
  inbox([failed('dst_w', null)]);
  await row('Hello dst_w');
});

describe('inbox standing approval notice', () => {
  it('shows the notice and its revoke after the row actions only on a covered row', async () => {
    inbox([failed('dst_s', 'sa_1'), failed('dst_n', null)]);
    const covered = await row('Hello dst_s');
    expect(await within(covered).findByText(NOTICE)).toBeDefined();
    expect(buttons(covered)).toEqual(['Send again', 'Cancel', 'Revoke standing approval']);
    const plain = await row('Hello dst_n');
    expect(within(plain).queryByText(NOTICE)).toBeNull();
    expect(buttons(plain)).toEqual(['Send again', 'Cancel']);
    expect(screen.getAllByText(NOTICE)).toHaveLength(1);
  });

  it('revokes sa_1 from the row after the confirm and shows what the revoke blocked', async () => {
    const blocked = { ...failed('dst_b', 'sa_1'), state: 'blocked', reason: 'policy_denied' };
    const { mutations } = inbox([failed('dst_s', 'sa_1')], [failed('dst_s', 'sa_1'), blocked]);
    const li = await row('Hello dst_s');
    fireEvent.click(await within(li).findByRole('button', { name: 'Revoke standing approval' }));
    expect(mutations()).toEqual([]);
    const confirm = screen.getByRole('alertdialog', { name: 'Revoke this standing approval?' });
    fireEvent.click(within(confirm).getByRole('button', { name: 'Revoke' }));
    await waitFor(() =>
      expect(mutations().map((c) => c.path)).toEqual([`${LIST_PATH}/sa_1/revoke`]),
    );
    const now = await row('Hello dst_b');
    await waitFor(() => expect(screen.queryByText(NOTICE)).toBeNull());
    expect(within(now).queryByText(NOTICE)).toBeNull();
  });
});
