import { createApiClient } from '@kronaut/sdk';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import { App, createApp } from '../../app.tsx';
import type { Me } from '../../base/api/me.ts';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';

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
  readonly me?: () => Response | undefined;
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
      if (instead !== undefined) return instead;
      if (current === null) return failure(401, 'unauthenticated');
      return Response.json({
        user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
        secondFactor: current,
        workspaces: [],
        closedWorkspaces: [],
      });
    },
  });
  const history = createMemoryHistory({ initialEntries: [path] });
  const { router, queryClient } = createApp(client, history);
  const app = <App router={router} queryClient={queryClient} client={client} />;
  render(strict ? <StrictMode>{app}</StrictMode> : app);
  const become = (next: Factor | null) => {
    current = next;
  };
  return { history, sent, become };
}

export async function click(name: string | RegExp): Promise<void> {
  const button = await screen.findByRole('button', { name });
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(button);
}

export const alertText = async () => (await screen.findByRole('alert')).textContent;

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
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });
}
