import { createApiClient } from '@kronaut/sdk';
import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { providerAppsQuery } from './queries.ts';
import { PROVIDER_APPS } from './testing.tsx';

describe('providerAppsQuery', () => {
  it('reads the workspace provider apps under its own key', async () => {
    const urls: string[] = [];
    const client = createApiClient({
      baseUrl: 'http://kronaut.test',
      fetch: async (input) => {
        urls.push(new URL((input as Request).url).pathname);
        return Response.json({ providers: PROVIDER_APPS });
      },
    });
    const options = providerAppsQuery(client, 'ws_7');
    expect(options.queryKey).toEqual(['system-provider-apps', 'ws_7']);
    expect(options.staleTime).toBe(30_000);

    const data = await new QueryClient().fetchQuery(options);
    expect(data).toEqual({ providers: PROVIDER_APPS });
    expect(urls).toEqual(['/v1/workspaces/ws_7/system/provider-apps']);
  });
});
