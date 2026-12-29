import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { render, screen, within } from '@testing-library/react';
import { App, createApp } from '../../../app.tsx';
import type { ProviderAppState } from './queries.ts';

const ORIGIN = 'https://kronaut.example.test';
const META = new Set(['facebook', 'instagram', 'threads']);

function setupUrls(provider: string) {
  const meta = META.has(provider);
  return {
    callbackUrl: provider === 'bluesky' ? null : `${ORIGIN}/v1/oauth/${provider}/callback`,
    deauthorizeUrl: meta ? `${ORIGIN}/v1/meta/${provider}/deauthorize` : null,
    deletionUrl: meta ? `${ORIGIN}/v1/meta/${provider}/deletion` : null,
  };
}

export function providerApp(
  provider: string,
  instanceApp: ProviderAppState['instanceApp'],
  workspaceApps = false,
): ProviderAppState {
  return {
    provider,
    instanceApp,
    workspaceApps,
    ...setupUrls(provider),
    scopes: null,
    setupCaveats: [],
    command: `docker compose run --rm cli kronaut provider-app register ${provider}`,
  };
}

export const INSTAGRAM_APP: ProviderAppState = {
  ...providerApp('instagram', 'misconfigured'),
  scopes: [
    'instagram_business_basic',
    'instagram_business_content_publish',
    'instagram_business_manage_comments',
    'instagram_business_manage_insights',
  ],
  setupCaveats: [
    { kind: 'login_availability', checked: '2026-12-29' },
    { kind: 'app_review', checked: '2026-10-23' },
    { kind: 'business_verification', checked: '2026-10-23' },
  ],
  command:
    'printf \'%s\' "$INSTAGRAM_APP_SECRET" | docker compose run --rm -T cli kronaut provider-app register instagram --client-id <instagram app id>',
};

export const X_APP: ProviderAppState = {
  ...providerApp('x_com', 'active', true),
  scopes: ['tweet.read', 'tweet.write', 'users.read', 'media.write', 'offline.access'],
  setupCaveats: [{ kind: 'paid_usage', checked: '2026-11-23' }],
  command:
    'printf \'%s\' "$X_CLIENT_SECRET" | docker compose run --rm -T cli kronaut provider-app register x_com --client-id <x oauth 2.0 client id>',
};

export const INSTAGRAM_STEPS = [
  'In Meta for Developers, open an app that already has Instagram login, or create one with the use case "Manage messaging & content on Instagram". Look for "API setup with Instagram login" under Use cases, Customize, or under Instagram in the left menu of a Business-type app. If it is in neither place, stop here: Kronaut can\'t connect through "API setup with Unified login" yet.',
  'Give the app the permissions listed below.',
  'In "API setup with Instagram login", open "Set up Instagram business login", then "Business login settings". Add the callback URL below under "OAuth redirect URIs". It must match exactly.',
  'Look at the next two fields first. If they already hold another service\'s addresses, use a different app, because replacing them cuts that service off from Meta\'s requests. Otherwise set the "Deauthorize callback URL" to https://kronaut.example.test/v1/meta/instagram/deauthorize and the "Data deletion request URL" to https://kronaut.example.test/v1/meta/instagram/deletion, then save.',
  'Under App roles, Roles, add each Instagram account as an Instagram Tester. It must be a public professional account. The account accepts the invite on Instagram\'s website, in its settings under "Tester Invites".',
  'In "Business login settings", copy the Instagram app ID and Instagram app secret, not the Meta ones, and run the command below on the server.',
];

export const X_STEPS = [
  'In the X developer console, create an app and set up OAuth 2.0 user authentication with the type "Web App, Automated App or Bot".',
  'Add the callback URL below and give the app read and write permissions.',
  'Copy the OAuth 2.0 Client ID and Client Secret, not the API key and secret, and run the command below on the server.',
];

export const PROVIDER_APPS: readonly ProviderAppState[] = [
  providerApp('bluesky', 'disabled'),
  INSTAGRAM_APP,
  X_APP,
  providerApp('youtube', 'none'),
];

const STATUS = '/v1/workspaces/ws_1/system';
const APPS = '/v1/workspaces/ws_1/system/provider-apps';
const WINDOW = { autoTotal: 0, duplicates: 0, onTimePct: null, unconfirmedPct: null };
const SYSTEM_STATUS = {
  broker: 'ok',
  slo: { day: WINDOW, week: WINDOW, targets: { duplicates: 0, onTimePct: 99, unconfirmedPct: 1 } },
  cron: [],
  incidents: [],
  apiVersions: [],
};
const ME = {
  user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
  instanceAdmin: true,
  instanceAdminsConfigured: true,
  workspaces: [{ id: 'ws_1', name: 'Studio', role: 'owner', canApprove: true }],
};

export type SetupCaveatKind = ProviderAppState['setupCaveats'][number]['kind'];

export const CAVEAT_TEXT: Readonly<Record<SetupCaveatKind, string>> = {
  app_review:
    'Only accounts you own or manage can connect until the network approves the app in its App Review.',
  business_verification:
    'To take the app live, the network asks for a business that has passed its Business Verification.',
  paid_usage:
    "The network bills the app's developer account for API use. Add credit there before you publish.",
  test_mode_token_expiry:
    'While the app is in test mode, the network ends sign-ins after a few days and every channel has to reconnect.',
  legal_entity: 'The network gives API access only to a registered company or other legal entity.',
  login_availability:
    "The network says newly created apps can't use the login Kronaut needs. If your app's setup doesn't offer it, you can't connect an account yet.",
  trial_access:
    'The network reviews the app before it gives you its ID and secret. After approval the app starts with trial access, and posts it creates are visible only to you until the network upgrades the app.',
};

export function mount(providers: readonly ProviderAppState[]): void {
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const path = new URL((input as Request).url).pathname;
      if (path === '/v1/me') return Response.json(ME);
      if (path === STATUS) return Response.json(SYSTEM_STATUS);
      if (path === APPS) return Response.json({ providers });
      return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: ['/settings/system'] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
}

export async function card(name = 'Instagram'): Promise<HTMLElement> {
  const region = await screen.findByRole('region', { name: 'Network apps' });
  await within(region).findByText(name, { selector: 'div' });
  return region;
}

export async function appGuide(app: ProviderAppState, name: string): Promise<HTMLElement> {
  mount([app]);
  const region = await card(name);
  return within(region).getByRole('region', { name });
}

export function steps(section: HTMLElement): string[] {
  const list = section.querySelector('ol');
  if (!list) throw new Error('no ordered list');
  return within(list)
    .getAllByRole('listitem')
    .map((item) => item.textContent ?? '');
}

export function codes(section: HTMLElement): string[] {
  return Array.from(section.querySelectorAll('code'), (code) => code.textContent ?? '');
}

export function caveatItems(section: HTMLElement): HTMLElement[] {
  return within(section)
    .queryAllByRole('listitem')
    .filter((item) => within(item).queryByText(/^Checked /) !== null);
}
