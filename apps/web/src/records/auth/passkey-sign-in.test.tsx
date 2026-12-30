// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { startAuthentication } from '@simplewebauthn/browser';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { passkeysWorkHere } from './passkey-support.ts';

vi.mock('@simplewebauthn/browser', () => ({
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
}));

const OPTIONS = { challenge: 'asked', rpId: 'kronaut.test' };
const ANSWER = {
  ...{ id: 'key', rawId: 'key', type: 'public-key' as const },
  response: {
    ...{ clientDataJSON: 'data', authenticatorData: 'device', signature: 'signed' },
    userHandle: 'person',
  },
};
const OFFER = { name: 'Sign in with a passkey' };
const FAILED = "That passkey didn't work. Try again or use another way to sign in.";

beforeEach(() => vi.stubGlobal('PublicKeyCredential', () => undefined));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.mocked(startAuthentication).mockReset();
});

function mount(answer: () => Response = () => Response.json({ status: 'signed_in' })) {
  const sent: { readonly path: string; readonly body: string }[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const path = new URL(request.url).pathname;
      if (request.method === 'POST') sent.push({ path, body: await request.text() });
      if (path === '/v1/auth/login/passkey/options') return Response.json({ options: OPTIONS });
      if (path === '/v1/auth/login/passkey') return answer();
      return Response.json({ error: { code: 'unauthenticated', message: '' } }, { status: 401 });
    },
  });
  const history = createMemoryHistory({ initialEntries: ['/login'] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return sent;
}

describe('signing in with a passkey (AUTH-07)', () => {
  it('stands above the email and sends what the browser answers', async () => {
    vi.mocked(startAuthentication).mockResolvedValue({ ...ANSWER, clientExtensionResults: {} });
    const sent = mount();
    const button = await screen.findByRole('button', OFFER);
    const email = screen.getByLabelText('Email');
    expect(button.compareDocumentPosition(email)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    fireEvent.click(button);
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(startAuthentication).toHaveBeenCalledWith({ optionsJSON: OPTIONS });
    expect(JSON.parse(sent[1]?.body ?? '')).toEqual({ passkey: ANSWER });
  });

  it('says the same for a closed window and for a refused passkey', async () => {
    vi.mocked(startAuthentication).mockRejectedValueOnce(new Error('closed'));
    vi.mocked(startAuthentication).mockResolvedValue({ ...ANSWER, clientExtensionResults: {} });
    const refused = { error: { code: 'unauthenticated', message: '' } };
    const sent = mount(() => Response.json(refused, { status: 401 }));
    fireEvent.click(await screen.findByRole('button', OFFER));
    expect((await screen.findByRole('alert')).textContent).toBe(FAILED);
    expect(sent).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', OFFER));
    await waitFor(() => expect(sent).toHaveLength(3));
    expect((await screen.findByRole('alert')).textContent).toBe(FAILED);
  });

  it('is not offered where the browser has no passkeys', async () => {
    vi.unstubAllGlobals();
    mount();
    await screen.findByLabelText('Email');
    expect(screen.queryByRole('button', OFFER)).toBeNull();
  });

  it.each([
    ['kronaut.example.test', true],
    ['localhost', true],
    ['192.0.2.7', false],
    ['[2001:db8::1]', false],
  ])('knows whether passkeys work on %s', (hostname, works) => {
    vi.stubGlobal('location', { hostname });
    expect(passkeysWorkHere()).toBe(works);
  });
});
