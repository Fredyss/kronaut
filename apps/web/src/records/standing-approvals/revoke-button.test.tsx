// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { dismissToast, Toaster, toast } from '@kronaut/ui';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import { RevokeStandingButton } from './revoke-button.tsx';

afterEach(() => {
  cleanup();
  const last = toast('');
  for (let id = 1; id <= last; id++) dismissToast(id);
});

interface Counts {
  posts: number;
  other: number;
}

function Watch({ counts }: { readonly counts: Counts }) {
  useQuery({
    queryKey: ['posts', 'ws_1', 'range', 'a', 'b'],
    queryFn: () => {
      counts.posts += 1;
      return [];
    },
  });
  useQuery({
    queryKey: ['posts', 'ws_2'],
    queryFn: () => {
      counts.other += 1;
      return [];
    },
  });
  return null;
}

function mount(respond: () => Promise<Response>, label?: string) {
  const posts: string[] = [];
  const counts: Counts = { posts: 0, other: 0 };
  const onRevoked = vi.fn();
  const onSubmit = vi.fn((event: { preventDefault(): void }) => event.preventDefault());
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      if (request.method !== 'POST') return Response.json({ items: [] });
      posts.push(new URL(request.url).pathname);
      return respond();
    },
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={client}>
        <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
          <Watch counts={counts} />
          <form onSubmit={onSubmit}>
            <RevokeStandingButton
              workspaceId="ws_1"
              standingApprovalId="sa_1"
              label={label}
              onRevoked={onRevoked}
            />
          </form>
          <Toaster dismissLabel="Dismiss" />
        </LocaleContext.Provider>
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  return { posts, counts, onRevoked, onSubmit };
}

const ok = async () => new Response(null, { status: 204 });

function confirmRevoke() {
  const confirm = screen.getByRole('alertdialog', { name: 'Revoke this standing approval?' });
  fireEvent.click(within(confirm).getByRole('button', { name: 'Revoke' }));
  return confirm;
}

describe('RevokeStandingButton', () => {
  it('revokes from inside a form, calls onRevoked and refetches only that workspace posts', async () => {
    const { posts, counts, onRevoked, onSubmit } = mount(ok);
    await waitFor(() => expect(counts.posts).toBe(1));
    fireEvent.click(screen.getByRole('button', { name: 'Revoke standing approval' }));
    expect(onSubmit).not.toHaveBeenCalled();
    confirmRevoke();
    await screen.findByText('Standing approval revoked.');
    await waitFor(() => expect(onRevoked).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(counts.posts).toBe(2));
    expect(counts.other).toBe(1);
    expect(posts).toEqual(['/v1/workspaces/ws_1/standing-approvals/sa_1/revoke']);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('uses the given label', () => {
    mount(ok, 'Revoke');
    expect(screen.getByRole('button', { name: 'Revoke' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Revoke standing approval' })).toBeNull();
  });

  it('disables the confirm while pending and closes it on settle', async () => {
    let release: (response: Response) => void = () => undefined;
    const { onRevoked } = mount(() => new Promise<Response>((done) => (release = done)));
    fireEvent.click(screen.getByRole('button', { name: 'Revoke standing approval' }));
    const confirm = confirmRevoke();
    await waitFor(() =>
      expect(within(confirm).getByRole('button', { name: 'Revoke' }).hasAttribute('disabled')).toBe(
        true,
      ),
    );
    release(new Response(null, { status: 204 }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(onRevoked).toHaveBeenCalledTimes(1);
  });

  it.each([
    [403, 'forbidden', 'This request was blocked. Reload the page and try again.'],
    [401, 'unauthenticated', null],
  ])('on a %i keeps onRevoked uncalled and toasts %s', async (status, code, message) => {
    const { onRevoked, counts } = mount(async () =>
      Response.json({ error: { code, message: '' } }, { status }),
    );
    await waitFor(() => expect(counts.posts).toBe(1));
    fireEvent.click(screen.getByRole('button', { name: 'Revoke standing approval' }));
    confirmRevoke();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    if (message !== null) {
      expect((await screen.findByRole('alert')).textContent).toContain(message);
    } else {
      expect(screen.queryByRole('alert')).toBeNull();
    }
    expect(screen.queryByText('Standing approval revoked.')).toBeNull();
    expect(screen.queryByText('The email or password is incorrect.')).toBeNull();
    expect(onRevoked).not.toHaveBeenCalled();
  });
});
