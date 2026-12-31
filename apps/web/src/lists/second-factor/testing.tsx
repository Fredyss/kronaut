import { createApiClient } from '@kronaut/sdk';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { onlineManager } from '@tanstack/react-query';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { ME_KEY, type Me } from '../../base/api/me.ts';
import { COLD, clearToasts, warmUp } from '../../composer/compose/testing.tsx';

type Factor = Me['secondFactor'];

export const NONE: Factor = {
  ...{ state: 'none', totp: 'none', recoveryCodesLeft: 0, needed: true, setupUntil: null },
  passkeys: { counting: 0, stale: 0 },
};
export const APP: Factor = { ...NONE, state: 'working', totp: 'on', recoveryCodesLeft: 10 };
export const KEY: Factor = { ...APP, totp: 'none', passkeys: { counting: 1, stale: 0 } };
export const BOTH: Factor = { ...KEY, totp: 'on' };
export const RIGHT = { setupUntil: '2099-01-01T00:00:00Z' };
export const CODES = Array.from({ length: 10 }, (_, n) => `ABCD-EFGH-JKMN-000${n}`);
export const MADE = {
  ...{ id: 'new', rawId: 'new', type: 'public-key' as const },
  response: {
    clientDataJSON: 'data',
    attestationObject: 'made',
    transports: ['internal' as const],
  },
};
export const SIGNED = {
  ...{ id: 'key', rawId: 'key', type: 'public-key' as const },
  response: { clientDataJSON: 'data', authenticatorData: 'device', signature: 'signed' },
};
export const PHONE = {
  ...{ id: 'pky_1', name: 'Phone', createdAt: '2026-12-03T10:00:00Z' },
  ...{ lastUsedAt: '2026-12-29T10:00:00Z', synced: true, state: 'counts' },
};
export const OLD = { ...PHONE, id: 'pky_2', name: 'Old', lastUsedAt: null, state: 'other_host' };

type Replies = Readonly<Record<string, () => Response | Promise<Response>>>;

interface Mounted {
  readonly factor: Factor;
  readonly items?: readonly object[];
  readonly host?: string | null;
  readonly replies?: Replies;
  readonly me?: () => Response | Promise<Response> | undefined;
  readonly list?: () => Response | Promise<Response>;
  readonly strict?: boolean;
}

export function failure(status: number, code: string, path = '', detail = ''): Response {
  const error = { code, message: '', details: [{ path, code: detail }] };
  return Response.json({ error }, { status });
}

const ASKED: Replies = {
  'passkeys/options': () => Response.json({ options: { challenge: 'new one' } }),
  'passkey-proof/options': () => Response.json({ options: { challenge: 'proof' } }),
};

export function openPage(
  path: string,
  { factor, items = [], host = 'k.example.test', ...rest }: Mounted,
) {
  const {
    replies,
    me = () => undefined,
    strict = false,
    list = () => Response.json({ host, items }),
  } = rest;
  const sent: { readonly path: string; readonly body: unknown }[] = [];
  let current: Factor | null = factor;
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const url = new URL(request.url).pathname.replace('/v1/auth/', '');
      if (request.method !== 'GET') {
        const text = await request.text();
        sent.push({ path: url, body: text === '' ? null : JSON.parse(text) });
        return (await { ...ASKED, ...replies }[url]?.()) ?? failure(500, 'internal');
      }
      if (url === 'passkeys') return await list();
      if (url !== '/v1/me') return failure(404, 'not_found');
      const instead = me();
      if (instead !== undefined) return await instead;
      if (current === null) return failure(401, 'unauthenticated');
      return meIn('en', current);
    },
  });
  const history = createMemoryHistory({ initialEntries: [path] });
  const loadPage = vi.fn<() => void>();
  const { router, queryClient } = createApp(client, history, loadPage);
  const app = <App router={router} queryClient={queryClient} client={client} />;
  render(strict ? <StrictMode>{app}</StrictMode> : app);
  const become = (next: Factor | null) => {
    current = next;
  };
  // As the window does when it gets the focus back after a while.
  const askAgain = () => queryClient.refetchQueries({ queryKey: ME_KEY });
  return { history, sent, become, askAgain, loadPage };
}

// The same person after a change of the language in another tab.
export function meIn(locale: string, secondFactor: Factor, id = 'usr_1'): Response {
  const user = { id, displayName: 'Ada', email: 'ada@example.test', locale };
  return Response.json({ user, secondFactor, workspaces: [], closedWorkspaces: [] });
}

export async function click(name: string | RegExp): Promise<void> {
  const button = await screen.findByRole('button', { name });
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(button);
}

export async function changePassword(): Promise<HTMLElement> {
  await click('Change password');
  const card = screen.getByRole('region', { name: 'Password' });
  for (const [label, value] of [
    ['Current password', 'old password'],
    ['New password', 'a much longer secret'],
    ['Repeat new password', 'a much longer secret'],
  ] as const) {
    // With a passkey nobody is asked for the current one.
    const field = within(card).queryByLabelText(label);
    if (field !== null) fireEvent.change(field, { target: { value } });
  }
  fireEvent.click(within(card).getByRole('button', { name: /^Save/ }));
  return card;
}

export async function proveByHand(): Promise<void> {
  const password = await screen.findByLabelText('Password', { selector: 'input' });
  fireEvent.change(password, { target: { value: 'secret' } });
  fireEvent.change(screen.getByLabelText('Authenticator code'), { target: { value: '123456' } });
}

export async function removePhone(): Promise<void> {
  await click('Remove Phone');
  await click('Remove');
}

export const alertText = async () => (await screen.findByRole('alert')).textContent;

// The hold of a change lives outside the page, so a request that never ended would hold the page of the next test.
const open: (() => void)[] = [];
export const never = () =>
  new Promise<Response>((resolve) => open.push(() => resolve(failure(502, 'internal'))));

async function endRequests(): Promise<void> {
  for (const end of open.splice(0)) end();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

// A real reload forgets everything but the storage of the tab.
export async function reload(): Promise<void> {
  const kept = { ...sessionStorage };
  cleanup();
  await endRequests();
  sessionStorage.clear();
  for (const [key, value] of Object.entries(kept)) sessionStorage.setItem(key, value);
}

export async function clearPage(): Promise<void> {
  cleanup();
  clearToasts();
  // A change that the test pressed last is only now on its way.
  await new Promise((resolve) => setTimeout(resolve, 20));
  sessionStorage.clear();
}

// The test file mocks '@simplewebauthn/browser' itself: vi.mock works only there.
export function withPasskeyBrowser(): void {
  warmUp(async () => {
    openPage('/settings/account', { factor: NONE });
    await screen.findByRole('heading', { name: 'Account', level: 2 }, COLD);
    cleanup();
    openPage('/second-factor', { factor: NONE });
    await screen.findByRole('button', { name: 'Email me the link' }, COLD);
  });
  beforeEach(() => {
    vi.stubGlobal('PublicKeyCredential', () => undefined);
    vi.mocked(startRegistration).mockResolvedValue({
      ...MADE,
      clientExtensionResults: {},
    });
    vi.mocked(startAuthentication).mockResolvedValue({ ...SIGNED, clientExtensionResults: {} });
  });
  afterEach(async () => {
    vi.useRealTimers();
    onlineManager.setOnline(true);
    await endRequests();
    await clearPage();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });
}
