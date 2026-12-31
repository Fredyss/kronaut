// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { startAuthentication } from '@simplewebauthn/browser';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRootRoute, createRouter, RouterContextProvider } from '@tanstack/react-router';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { ME_KEY } from '../../base/api/me.ts';
import { PasswordCard } from './password-form.tsx';

vi.mock('@simplewebauthn/browser', () => ({ startAuthentication: vi.fn() }));

const NEXT = 'a much longer secret';
const ANSWER = {
  ...{ id: 'key', rawId: 'key', type: 'public-key' as const },
  response: { clientDataJSON: 'data', authenticatorData: 'device', signature: 'signed' },
};
const DONE = () => new Response(null, { status: 204 });

let queryClient: QueryClient;

afterEach(() => {
  sessionStorage.clear();
  cleanup();
  vi.mocked(startAuthentication).mockReset();
});

const refused = (path: string, code: string) => () =>
  Response.json(
    { error: { code: 'unprocessable', message: '', details: [{ path, code }] } },
    { status: 422 },
  );

function mount(factor: object, reply: () => Response = DONE): unknown[] {
  const changes: unknown[] = [];
  queryClient = new QueryClient();
  queryClient.setQueryData(ME_KEY, { user: { id: 'usr_1' }, secondFactor: factor });
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      if (!request.url.endsWith('/password/change')) {
        return Response.json({ options: {}, user: { id: 'usr_1' }, secondFactor: factor });
      }
      changes.push(await request.json());
      return reply();
    },
  });
  vi.mocked(startAuthentication).mockResolvedValue({ ...ANSWER, clientExtensionResults: {} });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterContextProvider router={createRouter({ routeTree: createRootRoute() })}>
        <ApiClientContext value={client}>
          <PasswordCard />
        </ApiClientContext>
      </RouterContextProvider>
    </QueryClientProvider>,
  );
  fireEvent.click(button('Change password'));
  return changes;
}

const button = (name: string) => screen.getByRole('button', { name });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

function typeNew(repeat = NEXT): void {
  type('New password', NEXT);
  type('Repeat new password', repeat);
}

const keyed = (totp: string) => ({
  ...{ state: 'working', totp, passkeys: { counting: 1, stale: 0 } },
});

describe('changing the password with a passkey (AUTH-07)', () => {
  it('asks for no current password', async () => {
    const changes = mount(keyed('none'));
    expect(screen.queryByLabelText('Current password')).toBeNull();
    expect(document.activeElement).toBe(screen.getByLabelText('New password'));
    typeNew();
    fireEvent.click(button('Save with a passkey'));
    await waitFor(() => expect(changes).toEqual([{ newPassword: NEXT, passkey: ANSWER }]));
    await waitFor(() => expect(button('Change password')).toBeDefined());
  });

  it('checks the new password before it asks the browser', () => {
    mount(keyed('none'));
    typeNew('something else');
    fireEvent.click(button('Save with a passkey'));
    expect(screen.getByText("The passwords don't match.")).toBeDefined();
    expect(startAuthentication).not.toHaveBeenCalled();
  });

  it('keeps what was typed when the browser or the server refuses', async () => {
    const changes = mount(keyed('none'), refused('body.passkey', 'passkey_refused'));
    vi.mocked(startAuthentication).mockRejectedValueOnce(new Error('cancelled'));
    typeNew();
    fireEvent.click(button('Save with a passkey'));
    expect((await screen.findByRole('alert')).textContent).toMatch(/passkey didn't work/);
    expect(changes).toEqual([]);
    fireEvent.click(button('Save with a passkey'));
    await waitFor(() => expect(changes).toHaveLength(1));
    expect((await screen.findByRole('alert')).textContent).toMatch(/passkey didn't work/);
    expect(screen.getByLabelText('New password')).toHaveProperty('value', NEXT);
  });

  it('says at the new password that it is the old one', async () => {
    mount(keyed('none'), refused('body.newPassword', 'unchanged'));
    typeNew();
    fireEvent.click(button('Save with a passkey'));
    await waitFor(() =>
      expect(screen.getByLabelText('New password').getAttribute('aria-invalid')).toBe('true'),
    );
  });

  it('lets someone with an app type the current password and a code', async () => {
    const changes = mount(keyed('on'));
    fireEvent.click(button('Use password and code'));
    type('Current password', 'old password');
    type('Authenticator code', '123456');
    typeNew();
    fireEvent.click(button('Save'));
    await waitFor(() =>
      expect(changes).toEqual([
        { currentPassword: 'old password', newPassword: NEXT, code: '123456' },
      ]),
    );
  });

  it('goes back to the passkey when wrong codes switched the app off meanwhile', async () => {
    mount(keyed('on'));
    fireEvent.click(button('Use password and code'));
    act(() => {
      queryClient.setQueryData(ME_KEY, { user: { id: 'usr_1' }, secondFactor: keyed('off') });
    });
    await screen.findByRole('button', { name: 'Save with a passkey' });
    expect(screen.queryByLabelText('Current password')).toBeNull();
  });

  it('explains the way back when every passkey is for another address', () => {
    mount({ state: 'stuck', totp: 'none', passkeys: { counting: 0, stale: 1 } });
    expect(screen.getByText(/were made for another address/)).toBeDefined();
    expect(screen.queryByLabelText('New password')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Set it up' })).toBeNull();
  });

  it('leads to the setup instead after signing in with a recovery code', () => {
    const stale = { state: 'stuck', totp: 'none', passkeys: { counting: 0, stale: 1 } };
    mount({ ...stale, setupUntil: '2099-01-01T00:00:00Z' });
    expect(screen.getByText(/You signed in with a recovery code/)).toBeDefined();
    const link = screen.getByRole('link', { name: 'Set it up' });
    expect(link.getAttribute('href')).toBe('/second-factor');
  });
});
