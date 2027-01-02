// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import { ShareDialog } from './share-dialog.tsx';

afterEach(cleanup);

const LINKS = '/v1/workspaces/ws_1/review-links';
const REAUTH = '/v1/auth/reauthenticate';

interface Sent {
  readonly path: string;
  readonly body: Record<string, unknown> | null;
}

type Respond = (sent: Sent, attempt: number) => Response | undefined;

function failure(status: number, code: string, details: string[] = []): Response {
  const list = details.map((detail) => ({ path: 'body', code: detail }));
  return Response.json({ error: { code, message: '', details: list } }, { status });
}

function made(invited: boolean): Response {
  return Response.json(
    {
      id: 'rvl_1',
      postIds: ['post_1', 'post_2'],
      inviteeEmail: 'client@example.test',
      inviteeName: null,
      canComment: true,
      canDecide: false,
      language: 'en',
      status: 'active',
      expiresAt: '2026-12-29T00:00:00.000Z',
      createdAt: '2026-12-14T00:00:00.000Z',
      createdBy: 'usr_1',
      revokedAt: null,
      revokedBy: null,
      lastUsedAt: null,
      token: 'kro_rvw_secret',
      invited,
    },
    { status: 201 },
  );
}

const RULES = {
  mode: 'required',
  requiredApprovals: 1,
  allowSelfApproval: false,
  allowReviewerLinks: true,
  rescheduleToleranceMin: 0,
};

function policyAnswer(workspace: boolean, brand = workspace): Response {
  const override = { ...RULES, brandId: 'brand_1', version: 1, updatedAt: '2026-12-14T00:00:00Z' };
  return Response.json({
    workspace: null,
    brands: [{ ...override, allowReviewerLinks: brand }],
    effective: { ...RULES, allowReviewerLinks: workspace },
  });
}

function mount(respond?: Respond, policy: () => Response = () => policyAnswer(true)) {
  const sent: Sent[] = [];
  let attempt = 0;
  const onShared = vi.fn();
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    const path = new URL(request.url).pathname;
    if (path.endsWith('/approval-policy')) return policy();
    if (request.method === 'GET') return Response.json({ items: [] });
    const text = await request.clone().text();
    const entry = { path, body: text === '' ? null : JSON.parse(text) };
    sent.push(entry);
    if (path === LINKS) attempt += 1;
    const replaced = respond?.(entry, attempt);
    if (replaced !== undefined) return replaced;
    if (path === REAUTH) return Response.json({ reauthenticatedAt: '2026-12-14T00:00:00Z' });
    return made(true);
  };
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={client}>
        <LocaleContext.Provider value={{ locale: 'cs', choose: () => undefined }}>
          <ShareDialog
            workspaceId="ws_1"
            postIds={['post_1', 'post_2']}
            onClose={() => undefined}
            onShared={onShared}
          />
        </LocaleContext.Provider>
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  return { sent, onShared };
}

function dialog(): HTMLElement {
  return screen.getByRole('dialog', { name: 'Share for review' });
}

function fillEmail(value = 'client@example.test') {
  fireEvent.change(within(dialog()).getByLabelText('Their email'), { target: { value } });
}

function submit() {
  fireEvent.click(within(dialog()).getByRole('button', { name: 'Make link' }));
}

const linkPosts = (sent: Sent[]) => sent.filter((entry) => entry.path === LINKS);

describe('share for review', () => {
  it('asks for an email before it sends anything', async () => {
    const { sent } = mount();
    submit();
    expect(await within(dialog()).findByText('Enter their email.')).toBeTruthy();
    expect(sent).toEqual([]);
  });

  it('words the intro after the comment box', () => {
    mount();
    const comment = within(dialog()).getByLabelText('They can comment');
    expect(within(dialog()).getByText(/and can comment on them\.$/)).toBeTruthy();
    fireEvent.click(comment);
    expect(
      within(dialog()).getByText(
        'One person outside the workspace sees these 2 posts as they stand.',
      ),
    ).toBeTruthy();
  });

  it.each([400, 422])('puts a %s on body.inviteeEmail on the email field', async (status) => {
    const issue = {
      error: {
        code: 'invalid',
        message: '',
        details: [{ path: 'body.inviteeEmail', code: 'invalid_string' }],
      },
    };
    mount(() => Response.json(issue, { status }));
    fillEmail('odd@example.test');
    submit();
    await within(dialog()).findByText("This isn't an email address.");
    expect(within(dialog()).queryByRole('alert')).toBeNull();
  });

  it('points the deciding checkbox at its error', async () => {
    mount(() => failure(422, 'unprocessable', ['mail_unavailable']));
    fillEmail();
    fireEvent.click(within(dialog()).getByLabelText('They can approve or reject'));
    submit();
    const message = await within(dialog()).findByText(/can't send email/);
    const box = within(dialog()).getByLabelText('They can approve or reject');
    expect(box.getAttribute('aria-describedby')?.split(' ')).toContain(message.id);
  });

  it.each([
    [
      'off everywhere',
      () => policyAnswer(false),
      /An owner or admin can turn it on under Settings/,
    ],
    ['off for a brand', () => policyAnswer(true, false), /Some approval rules in this workspace/],
  ])('warns at the deciding checkbox when the policy has it %s', async (_, policy, text) => {
    mount(undefined, policy);
    const notice = await within(dialog()).findByText(text);
    const box = within(dialog()).getByLabelText('They can approve or reject');
    expect(box.getAttribute('aria-describedby')?.split(' ')).toContain(notice.id);
  });

  it('says nothing about the policy when it allows reviewers everywhere', async () => {
    const policy = vi.fn(() => policyAnswer(true));
    mount(undefined, policy);
    await waitFor(() => expect(policy).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(within(dialog()).queryByText(/approval rules/)).toBeNull();
  });

  it('makes one link for the posts, in the reader language, and shows it once', async () => {
    const { sent, onShared } = mount();
    fillEmail();
    fireEvent.click(within(dialog()).getByLabelText('They can approve or reject'));
    submit();
    const ready = await screen.findByRole('dialog', { name: 'Review link ready' });
    expect(within(ready).getByText(`${window.location.origin}/review#kro_rvw_secret`)).toBeTruthy();
    expect(within(ready).getByText('We emailed the link to client@example.test.')).toBeTruthy();
    expect(onShared).toHaveBeenCalledOnce();
    expect(linkPosts(sent)[0]?.body).toMatchObject({
      postIds: ['post_1', 'post_2'],
      inviteeEmail: 'client@example.test',
      canComment: true,
      canDecide: true,
      language: 'cs',
    });
  });

  it('tells the member to send the link when the invite mail failed', async () => {
    mount(() => made(false));
    fillEmail();
    submit();
    const ready = await screen.findByRole('dialog', { name: 'Review link ready' });
    expect(
      within(ready).getByText(
        "The email to client@example.test didn't go out. Send them this link yourself.",
      ),
    ).toBeTruthy();
  });

  const FIELD_ERRORS = [
    [
      'is_member',
      'Their email',
      'This person is a member of the workspace. Members review in the app.',
    ],
    ['in_past', 'The link works until', 'Pick a day from today up to 90 days ahead.'],
    ['too_long', 'The link works until', 'Pick a day from today up to 90 days ahead.'],
    [
      'mail_unavailable',
      'They can approve or reject',
      "This server can't send email, so they couldn't get a code. Turn off approving, or set up email first.",
    ],
  ] as const;

  it.each(FIELD_ERRORS)('puts %s on the field it is about', async (code, label, message) => {
    mount(() => failure(422, 'unprocessable', [code]));
    fillEmail();
    submit();
    await within(dialog()).findByText(message);
    const field = within(dialog()).getByLabelText(label);
    expect(field.closest('.flex-col')?.textContent).toContain(message);
    expect(within(dialog()).queryByRole('alert')).toBeNull();
  });

  const GENERAL_ERRORS = [
    [
      'no_destinations',
      failure(422, 'unprocessable', ['no_destinations']),
      'A post has no channel yet. Add a channel to every post first.',
    ],
    [
      'not_found',
      failure(422, 'unprocessable', ['not_found']),
      'A post was deleted in the meantime. Refresh and try again.',
    ],
    ['forbidden', failure(403, 'forbidden'), "You can't share one of these posts."],
  ] as const;

  it.each(GENERAL_ERRORS)('shows %s as a message under the form', async (_, response, message) => {
    mount(() => response.clone());
    fillEmail();
    submit();
    const alert = await within(dialog()).findByRole('alert');
    expect(alert.textContent).toBe(message);
  });

  it('says why a deciding link was refused', async () => {
    mount(() => failure(403, 'forbidden'));
    fillEmail();
    fireEvent.click(within(dialog()).getByLabelText('They can approve or reject'));
    submit();
    expect(
      await within(dialog()).findByText(
        "You can't approve one of these posts, so they can't either.",
      ),
    ).toBeTruthy();
  });

  it('asks for the password on a stale sign-in and sends the same link again', async () => {
    const { sent } = mount((entry, attempt) =>
      entry.path === LINKS && attempt === 1
        ? failure(403, 'forbidden', ['reauth_required'])
        : undefined,
    );
    fillEmail();
    fireEvent.click(within(dialog()).getByLabelText('They can approve or reject'));
    submit();
    await screen.findByText('Making a link that lets someone approve needs your password.');
    const password = await screen.findByLabelText('Password');
    fireEvent.change(password, { target: { value: 'secret' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await screen.findByRole('dialog', { name: 'Review link ready' });
    const tries = linkPosts(sent);
    expect(tries).toHaveLength(2);
    expect(tries[1]?.body).toEqual(tries[0]?.body);
    await waitFor(() => expect(sent.some((entry) => entry.path === REAUTH)).toBe(true));
  });
});
