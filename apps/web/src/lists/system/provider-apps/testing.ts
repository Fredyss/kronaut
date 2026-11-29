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
    callbackUrl: `https://kronaut.example.test/v1/oauth/${provider}/callback`,
    scopes: null,
    setupCaveats: [],
    command: `docker compose run --rm cli kronaut provider-app register ${provider}`,
  };
}

export const INSTAGRAM_APP: ProviderAppFixture = {
  ...providerApp('instagram', 'misconfigured'),
  scopes: [
    'instagram_business_basic',
    'instagram_business_content_publish',
    'instagram_business_manage_comments',
    'instagram_business_manage_insights',
  ],
  setupCaveats: [
    { kind: 'login_availability', checked: '2026-10-23' },
    { kind: 'app_review', checked: '2026-10-23' },
    { kind: 'business_verification', checked: '2026-10-23' },
  ],
  command:
    'printf \'%s\' "$INSTAGRAM_APP_SECRET" | docker compose run --rm -T cli kronaut provider-app register instagram --client-id <instagram app id>',
};

export const X_APP: ProviderAppFixture = {
  ...providerApp('x_com', 'active', true),
  scopes: ['tweet.read', 'tweet.write', 'users.read', 'media.write', 'offline.access'],
  setupCaveats: [{ kind: 'paid_usage', checked: '2026-11-23' }],
  command:
    'printf \'%s\' "$X_CLIENT_SECRET" | docker compose run --rm -T cli kronaut provider-app register x_com --client-id <x oauth 2.0 client id>',
};

export const INSTAGRAM_STEPS = [
  'In Meta for Developers, create an app of the Business type and add the Instagram use case with "API setup with Instagram login".',
  'Give the use case the permissions listed below.',
  'In the business login settings, add the callback URL below as a redirect URI. It must match exactly.',
  'In the same settings, set the deauthorize callback URL to https://kronaut.example.test/v1/meta/instagram/deauthorize and the data deletion request URL to https://kronaut.example.test/v1/meta/instagram/deletion.',
  'Add a public Instagram professional account as an Instagram Tester.',
  'Copy the Instagram app ID and Instagram app secret, not the Meta ones, and run the command below on the server.',
];

export const X_STEPS = [
  'In the X developer console, create an app and set up OAuth 2.0 user authentication with the type "Web App, Automated App or Bot".',
  'Add the callback URL below and give the app read and write permissions.',
  'Copy the OAuth 2.0 Client ID and Client Secret, not the API key and secret, and run the command below on the server.',
];

export const PROVIDER_APPS: readonly ProviderAppFixture[] = [
  providerApp('bluesky', 'disabled'),
  INSTAGRAM_APP,
  X_APP,
  providerApp('youtube', 'none'),
];
