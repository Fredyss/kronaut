// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { channel } from '../../composer/compose/testing.tsx';
import { AccessFields } from './access-fields.tsx';

afterEach(cleanup);

it('names a channel without a name by its network, once', async () => {
  const channels = [channel('acct_1', 'instagram', ''), channel('acct_2', 'instagram', 'Studio')];
  const fetch = async (raw: Request | URL | string) =>
    Response.json({ items: (raw as Request).url.endsWith('/channels') ? channels : [] });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={createApiClient({ baseUrl: 'http://kronaut.test', fetch })}>
        <AccessFields
          workspaceId="ws_1"
          access="restricted"
          reach={{ brandIds: new Set(), accountIds: new Set() }}
          onAccess={() => undefined}
          onChange={() => undefined}
        />
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  expect(await screen.findByRole('checkbox', { name: 'Instagram' })).toBeDefined();
  expect(screen.getByRole('checkbox', { name: 'Studio Instagram' })).toBeDefined();
});
