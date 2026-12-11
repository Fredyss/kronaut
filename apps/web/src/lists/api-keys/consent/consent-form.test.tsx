// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../../base/api/client.ts';
import { LocaleContext } from '../../../base/locale/context.ts';
import { ConsentForm } from './consent-form.tsx';
import { leaveTo } from './leave.ts';
import type { ConsentRequest } from './requests.ts';

vi.mock('./leave.ts', () => ({ leaveTo: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.mocked(leaveTo).mockClear();
});

const RESOURCE = 'https://kronaut.example.test/v1/workspaces/ws_1/mcp';
const REQUEST = {
  workspaceId: 'ws_1',
  query: {
    client_id: 'kc_1',
    redirect_uri: 'https://chat.example.test/cb',
    resource: RESOURCE,
    response_type: 'code',
    code_challenge: 'c'.repeat(43),
    code_challenge_method: 'S256',
    state: '12345678901234567890',
    scope: 'posts:read posts:draft media:write',
  },
};

const DESCRIBED: ConsentRequest = {
  client: { name: 'Chat agent', verifiedHost: null },
  redirectHost: 'chat.example.test',
  loopback: false,
  workspace: { id: 'ws_1', name: 'Studio' },
  offeredScopes: ['posts:read', 'media:read', 'posts:draft', 'posts:submit', 'media:write'],
  checkedScopes: ['posts:read', 'posts:draft'],
  denyUrl: 'https://chat.example.test/cb?error=access_denied',
  errorUrl: null,
};

function mount() {
  const bodies: Record<string, unknown>[] = [];
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    const path = new URL(request.url).pathname;
    if (path.endsWith('/agent-auth/consent')) {
      bodies.push(JSON.parse(await request.clone().text()));
      return Response.json({ redirectUrl: 'https://chat.example.test/cb?code=kro_code_x' });
    }
    return Response.json([]);
  };
  const client = createApiClient({ baseUrl: 'http://kronaut.test', fetch });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientContext.Provider value={client}>
        <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
          <ConsentForm request={REQUEST} described={DESCRIBED} onProblem={() => undefined} />
        </LocaleContext.Provider>
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  return bodies;
}

function box(name: RegExp): HTMLInputElement {
  return screen.getByRole('checkbox', { name }) as HTMLInputElement;
}

describe('consent form', () => {
  it("starts from the server's pre-checked scopes and locks posts:read on", () => {
    mount();
    expect(box(/posts:read/).checked).toBe(true);
    expect(box(/posts:read/).disabled).toBe(true);
    expect(box(/posts:draft/).checked).toBe(true);
    expect(box(/media:write/).checked).toBe(false);
  });

  it('sends the authorize request back unchanged with the chosen scopes, and leaves for the answer', async () => {
    const bodies = mount();
    fireEvent.click(box(/media:write/));
    fireEvent.click(box(/posts:draft/));
    fireEvent.click(screen.getByRole('button', { name: 'Allow' }));

    await waitFor(() =>
      expect(leaveTo).toHaveBeenCalledWith('https://chat.example.test/cb?code=kro_code_x'),
    );
    const { scope: _notSent, ...sent } = REQUEST.query;
    expect(bodies).toEqual([
      { ...sent, scopes: ['posts:read', 'media:write'], resourceScope: 'workspace' },
    ]);
  });

  it('sends the person to the deny URL on Deny', () => {
    mount();
    fireEvent.click(screen.getByRole('button', { name: 'Deny' }));
    expect(leaveTo).toHaveBeenCalledWith(DESCRIBED.denyUrl);
  });
});
