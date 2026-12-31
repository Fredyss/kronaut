// @vitest-environment happy-dom
import { ApiRequestError, createApiClient } from '@kronaut/sdk';
import { startAuthentication } from '@simplewebauthn/browser';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRootRoute, createRouter, RouterContextProvider } from '@tanstack/react-router';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { ME_KEY } from '../../base/api/me.ts';
import { PasswordDialog } from './password-dialog.tsx';
import type { Proof } from './second-factor.ts';

vi.mock('@simplewebauthn/browser', () => ({
  startAuthentication: vi.fn(),
  WebAuthnAbortService: { cancelCeremony: vi.fn() },
}));

let queryClient: QueryClient;

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
  vi.mocked(startAuthentication).mockReset();
});

const OPTIONS = { challenge: 'asked', rpId: 'kronaut.test', allowCredentials: [] };
const ANSWER = {
  ...{ id: 'key', rawId: 'key', type: 'public-key' as const },
  response: { clientDataJSON: 'data', authenticatorData: 'device', signature: 'signed' },
};

const refusal = (status: number, code: string) =>
  new ApiRequestError(status, { error: { code, message: '', details: [] } } as never);

const ADA = { id: 'usr_1' };

type Factor = 'on' | 'off' | 'none';

function mount(
  factor: Factor | object,
  error: Error | null = null,
  later: object | null = null,
): Proof[] {
  const proofs: Proof[] = [];
  queryClient = new QueryClient();
  const secondFactor = typeof factor === 'string' ? { totp: factor } : factor;
  queryClient.setQueryData(ME_KEY, { user: ADA, secondFactor });
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      if (!onlineManager.isOnline()) throw new TypeError('no network');
      return (input as Request).url.endsWith('/v1/me')
        ? Response.json({ user: ADA, secondFactor: later ?? secondFactor })
        : Response.json({ options: OPTIONS });
    },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterContextProvider router={createRouter({ routeTree: createRootRoute() })}>
        <ApiClientContext value={client}>
          <PasswordDialog
            pending={false}
            error={error}
            onConfirm={(proof) => proofs.push(proof)}
            onClose={() => undefined}
          />
        </ApiClientContext>
      </RouterContextProvider>
    </QueryClientProvider>,
  );
  return proofs;
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const confirm = () => screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement;

it.each([
  [null, /Sign out, then sign in with a recovery code/, null],
  ['2099-01-01T00:00:00Z', /You signed in with a recovery code/, '/second-factor'],
])(
  'names the next step when every passkey is stale (AUTH-07): right until %s',
  (setupUntil, text, link) => {
    mount({ state: 'stuck', totp: 'none', passkeys: { counting: 0, stale: 2 }, setupUntil });
    expect(screen.getByText(text)).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Set it up' })?.getAttribute('href') ?? null).toBe(
      link,
    );
  },
);

describe('confirming a password in the app (AUTH-06)', () => {
  it('asks only for the password without an authenticator app', () => {
    const proofs = mount('none');
    expect(screen.queryByLabelText('Authenticator code')).toBeNull();
    type('Password', 'correct horse');
    fireEvent.click(confirm());
    expect(proofs).toEqual([{ password: 'correct horse' }]);
  });

  it('asks for the code too with one', () => {
    const proofs = mount('on', refusal(401, 'unauthenticated'));
    type('Password', 'correct horse');
    expect(confirm().disabled).toBe(true);
    type('Authenticator code', '123456');
    fireEvent.click(confirm());
    expect(proofs).toEqual([{ password: 'correct horse', code: '123456' }]);
    expect(screen.getByRole('alert').textContent).toMatch(/Check the password and the code/);
  });

  it('offers what one person typed to nobody else', async () => {
    mount('on');
    const become = (user: object) =>
      act(async () => {
        queryClient.setQueryData(ME_KEY, { user, secondFactor: { totp: 'on' } });
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
    const typed = () =>
      ['Password', 'Authenticator code'].map(
        (label) => screen.getByLabelText<HTMLInputElement>(label).value,
      );
    type('Password', 'typed by Ada');
    type('Authenticator code', '123456');
    await become({ ...ADA });
    expect(typed()).toEqual(['typed by Ada', '123456']);
    await become({ id: 'usr_2' });
    expect(typed()).toEqual(['', '']);
  });

  it('asks to wait, not to check the password, when too many checks are waiting', () => {
    mount('none', refusal(429, 'rate_limited'));
    expect(screen.getByRole('alert').textContent).toMatch(/Too many attempts/);
    expect(screen.getByLabelText('Password').getAttribute('aria-invalid')).toBe('false');
  });

  it('explains how to switch the app back on', () => {
    mount('off');
    expect(screen.getByText(/Sign out, then sign in with a recovery code/)).toBeDefined();
  });
});

const keyed = (totp: Factor) => ({
  ...{ state: 'working', totp, passkeys: { counting: 1, stale: 0 } },
});
const button = (name: string) => screen.getByRole('button', { name });

describe('confirming with a passkey in the app (AUTH-07)', () => {
  it('offers the passkey first, and sends what the browser answers', async () => {
    vi.mocked(startAuthentication).mockResolvedValue({
      ...ANSWER,
      ...{ clientExtensionResults: {}, authenticatorAttachment: 'platform' },
      response: { ...ANSWER.response, userHandle: 'person' },
    });
    const proofs = mount(keyed('on'));
    expect(screen.queryByLabelText('Password')).toBeNull();
    expect(document.activeElement).toBe(button('Confirm with a passkey'));
    fireEvent.click(button('Confirm with a passkey'));
    await waitFor(() => expect(proofs).toHaveLength(1));
    expect(startAuthentication).toHaveBeenCalledWith({ optionsJSON: OPTIONS });
    expect(proofs).toEqual([
      { passkey: { ...ANSWER, response: { ...ANSWER.response, userHandle: 'person' } } },
    ]);
  });

  it('says so when the person closes the window, and can ask again', async () => {
    vi.mocked(startAuthentication)
      .mockRejectedValueOnce(new Error('cancelled'))
      .mockResolvedValueOnce({ ...ANSWER, clientExtensionResults: {} });
    const proofs = mount(keyed('none'));
    fireEvent.click(button('Confirm with a passkey'));
    expect((await screen.findByRole('alert')).textContent).toBe(
      "The passkey didn't work. Try again.",
    );
    fireEvent.click(button('Confirm with a passkey'));
    await waitFor(() => expect(proofs).toEqual([{ passkey: ANSWER }]));
  });

  it('says that there is no network, instead of waiting for it', async () => {
    mount({ totp: 'none', passkeys: { counting: 1, stale: 0 } });
    onlineManager.setOnline(false);
    fireEvent.click(screen.getByRole('button', { name: 'Confirm with a passkey' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/^Kronaut can't be reached/);
  });

  it('asks again who the person is when it fails: the passkey may be gone', async () => {
    vi.mocked(startAuthentication).mockRejectedValueOnce(new Error('cancelled'));
    mount(keyed('none'), null, { state: 'none', totp: 'none' });
    fireEvent.click(button('Confirm with a passkey'));
    expect(await screen.findByLabelText('Password')).toBeDefined();
  });

  it('lets someone with an app type instead', () => {
    const proofs = mount(keyed('on'));
    fireEvent.click(button('Use password and code'));
    expect(document.activeElement).toBe(screen.getByLabelText('Password'));
    type('Password', 'correct horse');
    type('Authenticator code', '123456');
    fireEvent.click(confirm());
    expect(proofs).toEqual([{ password: 'correct horse', code: '123456' }]);
    fireEvent.click(button('Use a passkey'));
    expect(screen.queryByLabelText('Password')).toBeNull();
  });

  it('goes back to the passkey when wrong codes switched the app off meanwhile', async () => {
    mount(keyed('on'));
    fireEvent.click(button('Use password and code'));
    act(() => {
      queryClient.setQueryData(ME_KEY, { user: ADA, secondFactor: keyed('off') });
    });
    await screen.findByRole('button', { name: 'Confirm with a passkey' });
    expect(screen.queryByText(/made for another address/)).toBeNull();
  });

  it.each(['none', 'off'] as const)('offers no password where it is not enough: app %s', (totp) => {
    mount(keyed(totp));
    expect(screen.queryByRole('button', { name: 'Use password and code' })).toBeNull();
  });

  it('explains the way back when every passkey is for another address', () => {
    mount({ state: 'stuck', totp: 'none', passkeys: { counting: 0, stale: 2 } });
    expect(screen.getByText(/were made for another address/)).toBeDefined();
    expect(screen.queryByLabelText('Password')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Confirm with a passkey' })).toBeNull();
  });
});
