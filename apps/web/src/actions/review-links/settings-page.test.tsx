// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import { ReviewLinkSettingsPage } from './settings-page.tsx';

afterEach(cleanup);

const LINKS = '/v1/workspaces/ws_1/review-links';

type Row = Readonly<Record<string, unknown>>;

function link(id: string, extra: Row = {}): Row {
  return {
    id,
    postIds: ['post_1', 'post_2'],
    inviteeEmail: `${id}@example.test`,
    inviteeName: null,
    erased: false,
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
    ...extra,
  };
}

function mount(role: string, rows: Row[]) {
  const live = rows.map((row) => ({ ...row }));
  const revoked: string[] = [];
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    const path = new URL(request.url).pathname;
    if (path === '/v1/me') {
      return Response.json({
        user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
        workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
      });
    }
    if (path === LINKS) return Response.json({ items: live, nextCursor: null });
    const id = path.slice(LINKS.length + 1).replace('/revoke', '');
    revoked.push(id);
    const row = live.find((item) => item.id === id);
    if (row !== undefined) Object.assign(row, { status: 'revoked', revokedAt: row.createdAt });
    return new Response(null, { status: 204 });
  };
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={client}>
        <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
          <ReviewLinkSettingsPage />
        </LocaleContext.Provider>
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  return { revoked };
}

async function row(text: string): Promise<HTMLElement> {
  const item = (await screen.findByText(text)).closest('li');
  if (item === null) throw new Error(`no row for ${text}`);
  return item;
}

describe('review link settings', () => {
  it('lists links with what each allows, and offers revoke on active ones only', async () => {
    mount('editor', [
      link('ana', { inviteeName: 'Ana', canDecide: true }),
      link('old', { status: 'expired' }),
    ]);
    const active = await row('Ana · ana@example.test');
    expect(within(active).getByText('Active · Can approve and comment · 2 posts')).toBeTruthy();
    expect(within(active).getByRole('button', { name: 'Revoke' })).toBeTruthy();
    const expired = await row('old@example.test');
    expect(within(expired).queryByRole('button', { name: 'Revoke' })).toBeNull();
  });

  it.each([
    [true, true, 'Can approve and comment'],
    [true, false, 'Can approve'],
    [false, true, 'Can comment'],
    [false, false, 'Read only'],
  ])(
    'says what a link with decide %s and comment %s allows',
    async (canDecide, canComment, text) => {
      mount('editor', [link('ana', { canDecide, canComment })]);
      const item = await row('ana@example.test');
      expect(within(item).getByText(`Active · ${text} · 2 posts`)).toBeTruthy();
    },
  );

  it('revokes a link only after the member confirms', async () => {
    const { revoked } = mount('owner', [link('ana')]);
    const item = await row('ana@example.test');
    fireEvent.click(within(item).getByRole('button', { name: 'Revoke' }));
    const confirm = await screen.findByRole('alertdialog');
    expect(revoked).toEqual([]);
    fireEvent.click(within(confirm).getByRole('button', { name: 'Revoke' }));
    await waitFor(() => expect(revoked).toEqual(['ana']));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Revoke' })).toBeNull());
  });

  it('tells a role that cannot make links so, without asking for them', async () => {
    mount('contributor', [link('ana')]);
    expect(await screen.findByText("Your role can't make or see review links.")).toBeTruthy();
    expect(screen.queryByText('ana@example.test')).toBeNull();
  });
});
