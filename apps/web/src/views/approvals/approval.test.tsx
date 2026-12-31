// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';

afterEach(cleanup);

const BASE = '/v1/workspaces/ws_1';
const REQUESTS = `${BASE}/posts/post_1/approval-requests`;
const DECISIONS = `${BASE}/approval-requests/req_1/decisions`;

function me(canApprove: boolean) {
  return {
    user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
    workspaces: [{ id: 'ws_1', name: 'Studio', role: 'editor', canApprove }],
  };
}

const VALUES = { mode: 'required', requiredApprovals: 2, allowSelfApproval: false };
const POLICY = {
  workspace: null,
  brands: [],
  effective: { ...VALUES, rescheduleToleranceMin: 0 },
};

function post(summary: string, destinations: unknown[] = []) {
  return {
    id: 'post_1',
    version: 4,
    title: null,
    scheduleMode: 'unscheduled',
    scheduleLocal: null,
    scheduleTz: null,
    publishSummary: summary,
    tags: [],
    items: [{ position: 0, role: 'main', doc: {}, media: [] }],
    variants: [],
    destinations,
    approval:
      summary === 'in_review'
        ? { requestId: 'req_1', state: 'open', postVersion: 4, resolvedAt: null }
        : null,
    createdAt: '2026-10-24T07:00:00.000Z',
    updatedAt: '2026-10-24T07:00:00.000Z',
  };
}

function destination(id: string, provider: string, state: string) {
  return {
    id,
    accountId: 'acct_tt',
    provider,
    publishType: 'video',
    deliveryMode: 'auto',
    variant: null,
    settings: {},
    signature: null,
    signatureHeld: false,
    skipSignature: false,
    sourceGroupId: null,
    standingApprovalId: null,
    state,
    stateReason: null,
    version: 1,
    frozenAt: null,
    scheduledAt: null,
    remoteUrl: null,
    publishedAt: null,
    lastErrorCode: null,
  };
}

type Decision = { decision: string; userId: string; createdAt: string };

function request(state: string, by: string, decisions: Decision[] = [], bound = false) {
  return {
    id: 'req_1',
    state,
    voidReason: null,
    note: 'Please check the link',
    requestedBy: { kind: 'user', id: by },
    isOwnRequest: by === 'usr_1',
    requiredApprovals: 2,
    postVersion: 4,
    createdAt: '2026-10-24T07:30:00.000Z',
    resolvedAt: null,
    destinations: [
      {
        destinationId: 'destination_1',
        scheduleBound: bound,
        shownLocal: bound ? '2099-01-02T10:30:00' : null,
        shownTz: bound ? 'Europe/Bratislava' : null,
        toleranceMin: bound ? 15 : null,
        needsConsent: false,
      },
    ],
    decisions,
    warnings: null as object | null,
  };
}

function needingConsent(sent: ReturnType<typeof request>) {
  return { ...sent, destinations: sent.destinations.map((d) => ({ ...d, needsConsent: true })) };
}

const APPROVED: Decision = {
  decision: 'approve',
  userId: 'usr_9',
  createdAt: '2026-10-24T08:00:00.000Z',
};

interface Call {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}

interface Scenario {
  readonly canApprove: boolean;
  readonly summary: string;
  readonly destinations?: unknown[];
  requests(): unknown[];
  respond?(call: Call): Response | undefined;
}

async function bodyOf(raw: Request): Promise<unknown> {
  const text = await raw.text();
  return text === '' ? null : JSON.parse(text);
}

function mount(scenario: Scenario) {
  const calls: Call[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const raw = input as Request;
      const path = new URL(raw.url).pathname;
      const call = {
        method: raw.method,
        path,
        body: await bodyOf(raw),
      };
      calls.push(call);
      const replaced = scenario.respond?.(call);
      if (replaced !== undefined) return replaced;
      if (path === '/v1/me') return Response.json(me(scenario.canApprove));
      if (path === `${BASE}/channels`) return Response.json({ items: [] });
      if (path === `${BASE}/approval-policy`) return Response.json(POLICY);
      if (path === `${BASE}/posts/post_1`) {
        return Response.json(post(scenario.summary, scenario.destinations));
      }
      if (path === REQUESTS) return Response.json({ items: scenario.requests() });
      return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: ['/posts/post_1'] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { calls, writes: () => calls.filter((c) => c.method !== 'GET') };
}

function forbidden(code: string): Response {
  return Response.json(
    { error: { code: 'forbidden', message: '', details: [{ path: 'authorization', code }] } },
    { status: 403 },
  );
}

warmUp(async () => {
  mount({ canApprove: true, summary: 'in_review', requests: () => [request('open', 'usr_2', [])] });
  await screen.findByText('0 of 2 approvals', {}, COLD);
});

describe('approval panel', () => {
  it('lets an approver approve and shows the updated count', async () => {
    let decided = false;
    const { writes } = mount({
      canApprove: true,
      summary: 'in_review',
      requests: () => [request('open', 'usr_2', decided ? [APPROVED] : [])],
      respond: (call) => {
        if (call.path !== DECISIONS) return undefined;
        decided = true;
        return Response.json(request('open', 'usr_2', [APPROVED]));
      },
    });
    expect(await screen.findByText('0 of 2 approvals')).toBeDefined();
    expect(screen.getByText('Waiting for approval')).toBeDefined();
    expect(screen.getByText('Please check the link')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Ask for changes' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Withdraw' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));

    expect(await screen.findByText('1 of 2 approvals')).toBeDefined();
    expect(writes()).toEqual([{ method: 'POST', path: DECISIONS, body: { decision: 'approve' } }]);
  });

  it('asks for the password when the session is stale and retries the decision', async () => {
    let attempts = 0;
    const { writes } = mount({
      canApprove: true,
      summary: 'in_review',
      requests: () => [request('open', 'usr_2')],
      respond: (call) => {
        if (call.path === '/v1/auth/reauthenticate') {
          return Response.json({ reauthenticatedAt: '2026-10-24T09:00:00.000Z' });
        }
        if (call.path !== DECISIONS) return undefined;
        attempts += 1;
        return attempts === 1
          ? forbidden('reauth_required')
          : Response.json(request('open', 'usr_2', [APPROVED]));
      },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Reject' }));

    const dialog = await screen.findByRole('dialog', { name: 'Confirm your password' });
    const password = screen.getByLabelText('Password');
    expect(password.getAttribute('autocomplete')).toBe('current-password');
    expect(document.activeElement).toBe(password);
    expect(dialog).toBeDefined();
    fireEvent.change(password, { target: { value: 'correct horse' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() => expect(attempts).toBe(2));
    expect(writes().map((c) => [c.path, c.body])).toEqual([
      [DECISIONS, { decision: 'reject' }],
      ['/v1/auth/reauthenticate', { password: 'correct horse' }],
      [DECISIONS, { decision: 'reject' }],
    ]);
  });

  it('shows the requester Withdraw and no decision buttons', async () => {
    const { writes } = mount({
      canApprove: true,
      summary: 'in_review',
      requests: () => [request('open', 'usr_1')],
      respond: (call) =>
        call.path.endsWith('/withdraw') ? Response.json(request('withdrawn', 'usr_1')) : undefined,
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Withdraw' }));
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(screen.getByText(/Requested by you/)).toBeDefined();
    await waitFor(() =>
      expect(writes().map((c) => c.path)).toEqual([`${BASE}/approval-requests/req_1/withdraw`]),
    );
  });

  it('hides every action from the sponsor of the key that opened the request', async () => {
    const opened = { ...request('open', 'usr_2'), requestedBy: { kind: 'grant', id: 'grant_1' } };
    mount({
      canApprove: true,
      summary: 'in_review',
      requests: () => [{ ...opened, isOwnRequest: true }],
    });
    expect(await screen.findByText(/Requested by an API key/)).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Withdraw' })).toBeNull();
  });

  it('offers to schedule the approved channel while another one is already scheduled', async () => {
    mount({
      canApprove: true,
      summary: 'scheduled',
      destinations: [
        destination('destination_1', 'bluesky', 'draft'),
        destination('destination_2', 'mastodon', 'scheduled'),
      ],
      requests: () => [request('approved', 'usr_2', [APPROVED], true)],
    });
    expect(await screen.findByRole('button', { name: 'Schedule as approved' })).toBeDefined();
  });

  it('schedules an approved, time-bound post at the approved time', async () => {
    const { writes } = mount({
      canApprove: false,
      summary: 'draft',
      requests: () => [request('approved', 'usr_1', [APPROVED, APPROVED], true)],
      respond: (call) =>
        call.path.endsWith('/schedule') ? Response.json(post('scheduled')) : undefined,
    });
    expect(await screen.findByText(/\(Europe\/Bratislava\) ± 15 minutes/)).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Schedule as approved' }));

    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0]).toEqual({
      method: 'POST',
      path: `${BASE}/posts/post_1/schedule`,
      body: {
        expectedVersion: 4,
        mode: 'instant',
        scheduleLocal: '2099-01-02T10:30:00',
        scheduleTz: 'Europe/Bratislava',
      },
    });
  });

  it('asks before it schedules an approved post that may already be live', async () => {
    const details = [{ path: 'body.acknowledgeDuplicate', code: 'duplicate_risk' }];
    const { writes } = mount({
      canApprove: false,
      summary: 'draft',
      requests: () => [request('approved', 'usr_1', [APPROVED, APPROVED], true)],
      respond: (call) =>
        call.path.endsWith('/schedule')
          ? Response.json(
              { error: { code: 'unprocessable', message: '', details } },
              { status: 422 },
            )
          : undefined,
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Schedule as approved' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: 'This may post twice' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send again anyway' }));

    await waitFor(() => expect(writes()).toHaveLength(2));
    expect(writes()[0]?.body).not.toHaveProperty('acknowledgeDuplicate');
    expect(writes()[1]?.body).toMatchObject({
      scheduleLocal: '2099-01-02T10:30:00',
      acknowledgeDuplicate: true,
    });
  });

  it('asks for a new approval when the post changed after it was approved', async () => {
    mount({
      canApprove: false,
      summary: 'draft',
      requests: () => [request('approved', 'usr_1', [APPROVED, APPROVED], true)],
      respond: (call) =>
        call.path.endsWith('/schedule')
          ? Response.json({ error: { code: 'approval_required', message: '' } }, { status: 403 })
          : undefined,
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Schedule as approved' }));

    expect(
      await screen.findByText('This post changed after it was approved: request approval again.'),
    ).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Request approval again' }));
    expect(await screen.findByLabelText('Note for approvers (optional)')).toBeDefined();
  });

  it('takes the TikTok choices with the approve, offering only "Only me" before the audit', async () => {
    const tiktok = destination('destination_1', 'tiktok', 'draft');
    const live = {
      nickname: 'ada.makes',
      avatarUrl: null,
      options: { privacyLevel: [{ value: 'SELF_ONLY', label: 'SELF_ONLY' }] },
      disabled: [],
      maxVideoDurationSec: 600,
      appReviewed: false,
    };
    const { writes } = mount({
      canApprove: true,
      summary: 'in_review',
      destinations: [tiktok],
      requests: () => [needingConsent(request('open', 'usr_2'))],
      respond: (call) => {
        if (call.path === `${BASE}/channels/acct_tt/live-options`) return Response.json(live);
        return call.path === DECISIONS
          ? Response.json(request('open', 'usr_2', [APPROVED]))
          : undefined;
      },
    });
    expect(await screen.findByText('Posting as ada.makes', {}, COLD)).toBeDefined();
    const approve = screen.getByRole('button', { name: 'Approve' }) as HTMLButtonElement;
    expect(approve.disabled).toBe(true);
    expect(
      screen.getAllByRole('radio').map((radio) => radio.closest('label')?.textContent),
    ).toEqual(['Only me']);
    expect(
      screen.getByText(
        "Until TikTok audits this server's app, posts are visible only to their creator.",
      ),
    ).toBeDefined();
    fireEvent.click(screen.getByRole('switch', { name: 'Disclose video content' }));
    const branded = screen.getByRole('checkbox', { name: /Branded content/ }) as HTMLInputElement;
    expect(branded.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: /Your brand/ }));
    fireEvent.click(screen.getByRole('radio', { name: 'Only me' }));
    expect(approve.disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    await waitFor(() => expect(approve.disabled).toBe(false));
    fireEvent.click(approve);

    await waitFor(() => expect(writes()).toHaveLength(2));
    expect(writes().map((c) => c.body)).toEqual([
      { decision: 'reject' },
      {
        decision: 'approve',
        consent: {
          destination_1: {
            privacyLevel: 'SELF_ONLY',
            allowComment: false,
            allowDuet: false,
            allowStitch: false,
            disclosure: { yourBrand: true, brandedContent: false },
          },
        },
      },
    ]);
  });

  it('shows an approver what is odd in the content before the decision buttons', async () => {
    const warnings = {
      complete: false,
      hiddenCharacters: 2,
      hiddenText: 'ok',
      textDirection: true,
      links: [
        { host: 'xn--pypal-4ve.com', typed: 'pаypal.com', reasons: ['lookalike'] },
        { host: 'bank.sk', typed: null, reasons: [] },
      ],
    };
    mount({
      canApprove: true,
      summary: 'in_review',
      requests: () => [{ ...request('open', 'usr_2'), warnings }],
    });
    const note = await screen.findByRole('note');
    expect([...note.querySelectorAll('li')].map((line) => line.textContent)).toEqual([
      "Part of the content couldn't be checked. Read it carefully.",
      "The text has 2 characters you can't see.",
      'They spell out: ok',
      'Hidden marks change the order in which the text is shown. It may read differently from how it is written.',
      'pаypal.com (xn--pypal-4ve.com): the address uses characters that look like other letters.',
    ]);
    expect(screen.getByText('pаypal.com (xn--pypal-4ve.com), bank.sk')).toBeDefined();
    const approve = screen.getByRole<HTMLButtonElement>('button', { name: 'Approve' });
    expect(approve.disabled).toBe(false);
    expect(note.compareDocumentPosition(approve)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('shows the same warnings once to someone who cannot decide', async () => {
    const warnings = {
      complete: true,
      hiddenCharacters: 2,
      hiddenText: null,
      textDirection: false,
      links: [],
    };
    mount({
      canApprove: false,
      summary: 'in_review',
      requests: () => [{ ...request('open', 'usr_2'), warnings }],
    });
    expect((await screen.findAllByRole('note')).length).toBe(1);
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  });

  it('only lists the links when nothing is odd', async () => {
    const warnings = {
      complete: true,
      hiddenCharacters: 0,
      hiddenText: null,
      textDirection: false,
      links: [{ host: 'bank.sk', typed: null, reasons: [] }],
    };
    mount({
      canApprove: true,
      summary: 'in_review',
      requests: () => [{ ...request('open', 'usr_2'), warnings }],
    });
    expect(await screen.findByText('bank.sk')).toBeDefined();
    expect(screen.queryByRole('note')).toBeNull();
  });
});
