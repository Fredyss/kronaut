import type { SystemProviderAppsResponse } from '@kronaut/sdk';

export type ProviderAppFixture = SystemProviderAppsResponse['providers'][number];

export function providerApp(
  provider: string,
  instanceApp: ProviderAppFixture['instanceApp'],
  workspaceApps = false,
): ProviderAppFixture {
  return {
    provider,
    instanceApp,
    workspaceApps,
    callbackUrl: `https://kronaut.test/v1/oauth/${provider}/callback`,
    scopes: null,
    setupCaveats: [],
    command: `kronaut provider-app register ${provider}`,
  };
}

export const PROVIDER_APPS: readonly ProviderAppFixture[] = [
  providerApp('bluesky', 'disabled'),
  providerApp('instagram', 'misconfigured'),
  providerApp('x_com', 'active', true),
  providerApp('youtube', 'none'),
];
