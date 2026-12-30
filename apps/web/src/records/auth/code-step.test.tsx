// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App, createApp } from '../../app.tsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const CODE_PATH = '/v1/auth/login/code';
const APP = 'Authenticator code';
const RECOVERY = 'Recovery code';

function failure(status: number, code: string, detail?: string): Response {
  const details = detail === undefined ? undefined : [{ path: 'body.code', code: detail }];
  return Response.json({ error: { code, message: '', details } }, { status });
}

function mount(
  methods: readonly string[],
  replies: Response[] = [],
  { appOff = false }: { readonly appOff?: boolean } = {},
) {
  const codes: unknown[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const path = new URL(request.url).pathname;
      if (path === '/v1/auth/login') {
        return Response.json({ status: 'code_required', challenge: 'kro_chl_1', methods, appOff });
      }
      if (path === CODE_PATH) {
        codes.push(await request.json());
        return replies.shift() ?? Response.json({ status: 'signed_in', userId: 'usr_1' });
      }
      return failure(401, 'unauthenticated');
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: ['/login'] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { codes };
}

async function enterPassword(): Promise<void> {
  fireEvent.change(await screen.findByLabelText('Email'), {
    target: { value: 'ada@example.test' },
  });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'correct horse' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  await screen.findByRole('button', { name: 'Back to the password' });
}

function send(label: string, value: string): void {
  const button = screen.getByRole('button', { name: 'Sign in' });
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
  button.focus();
  fireEvent.click(button);
}

describe('the code step of signing in (AUTH-06)', () => {
  it('sends the challenge with the authenticator code', async () => {
    const { codes } = mount(['totp', 'recovery_code']);
    await enterPassword();
    const input = screen.getByLabelText(APP);
    expect(input.getAttribute('autocomplete')).toBe('one-time-code');
    expect(document.activeElement).toBe(input);
    expect(screen.queryByLabelText('Password')).toBeNull();
    send(APP, '123456');
    await waitFor(() =>
      expect(codes).toEqual([{ challenge: 'kro_chl_1', method: 'totp', code: '123456' }]),
    );
  });

  it('clears a wrong code, says so and takes another', async () => {
    const { codes } = mount(['totp'], [failure(422, 'unprocessable', 'incorrect')]);
    await enterPassword();
    expect(screen.queryByRole('button', { name: 'Use a recovery code instead' })).toBeNull();
    send(APP, '000000');
    expect((await screen.findByRole('alert')).textContent).toBe(
      "That code didn't work. Enter the one your app shows now.",
    );
    const input = screen.getByLabelText(APP) as HTMLInputElement;
    expect(input.value).toBe('');
    expect(document.activeElement).toBe(input);
    send(APP, '123456');
    await waitFor(() => expect(codes).toHaveLength(2));
  });

  it('switches to a recovery code and back', async () => {
    const { codes } = mount(['totp', 'recovery_code']);
    await enterPassword();
    fireEvent.click(screen.getByRole('button', { name: 'Use a recovery code instead' }));
    fireEvent.click(screen.getByRole('button', { name: 'Use the authenticator app instead' }));
    expect(screen.getByLabelText(APP)).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Use a recovery code instead' }));
    expect(document.activeElement).toBe(screen.getByLabelText(RECOVERY));
    send(RECOVERY, 'k7qw-3mzx');
    await waitFor(() =>
      expect(codes).toEqual([
        { challenge: 'kro_chl_1', method: 'recovery_code', code: 'k7qw-3mzx' },
      ]),
    );
  });

  it('moves on to the recovery code when the app is switched off', async () => {
    mount(['totp', 'recovery_code'], [failure(422, 'unprocessable', 'switched_off')]);
    await enterPassword();
    send(APP, '000000');
    const input = await screen.findByLabelText(RECOVERY);
    expect(document.activeElement).toBe(input);
    expect(screen.getByText(/switched off after too many wrong ones/)).toBeDefined();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Use the authenticator app instead' })).toBeNull();
  });

  it('asks for a recovery code when the account has a passkey and no app', async () => {
    const { codes } = mount(['passkey', 'recovery_code']);
    await enterPassword();
    expect(screen.queryByText(/switched off after too many wrong ones/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Use the authenticator app instead' })).toBeNull();
    send(RECOVERY, 'k7qw-3mzx');
    await waitFor(() =>
      expect(codes).toEqual([
        { challenge: 'kro_chl_1', method: 'recovery_code', code: 'k7qw-3mzx' },
      ]),
    );
  });

  it('says that the app is switched off, also on an account with a passkey', async () => {
    mount(['passkey', 'recovery_code'], [], { appOff: true });
    await enterPassword();
    expect(screen.getByText(/switched off after too many wrong ones/)).toBeDefined();
  });

  it('offers the passkey first where the browser has them, and alone when no code works', async () => {
    vi.stubGlobal('PublicKeyCredential', () => undefined);
    mount(['passkey', 'totp']);
    await enterPassword();
    const offer = { name: 'Sign in with a passkey' };
    const [first] = screen.getAllByRole('button');
    expect(first).toBe(screen.getByRole('button', offer));
    cleanup();
    mount(['passkey']);
    await enterPassword();
    expect(screen.getByRole('alert').textContent).toBe(
      "Codes don't work for this account right now. Use your passkey.",
    );
    expect(screen.getByRole('button', offer)).toBeDefined();
  });

  it('says who can help when no kind of code works', async () => {
    mount([]);
    await enterPassword();
    expect(screen.getByRole('alert').textContent).toMatch(/Ask the person who runs this Kronaut/);
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('tells the person to wait while the kind waits', async () => {
    mount(['totp'], [failure(429, 'rate_limited')]);
    await enterPassword();
    send(APP, '123456');
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Too many attempts. Wait a moment and try again.',
    );
  });

  it('goes back to the password when the challenge has ended', async () => {
    mount(['totp'], [failure(401, 'unauthenticated')]);
    await enterPassword();
    send(APP, '123456');
    expect((await screen.findByRole('status')).textContent).toBe(
      'The sign-in has expired. Enter your password again.',
    );
    expect((screen.getByLabelText('Password') as HTMLInputElement).value).toBe('');
  });

  it('goes back to the password on request', async () => {
    mount(['totp']);
    await enterPassword();
    fireEvent.click(screen.getByRole('button', { name: 'Back to the password' }));
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeDefined();
  });
});
