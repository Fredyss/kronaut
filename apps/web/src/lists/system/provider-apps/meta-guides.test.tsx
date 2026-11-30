// @vitest-environment happy-dom
import { cleanup, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ProviderAppState } from './queries.ts';
import { appGuide, CAVEAT_TEXT, caveatItems, codes, providerApp, steps } from './testing.tsx';

afterEach(() => {
  cleanup();
});

const FACEBOOK_APP: ProviderAppState = {
  ...providerApp('facebook', 'misconfigured'),
  scopes: [
    'pages_show_list',
    'pages_manage_posts',
    'pages_read_engagement',
    'pages_manage_engagement',
    'read_insights',
  ],
  setupCaveats: [
    { kind: 'app_review', checked: '2026-11-30' },
    { kind: 'business_verification', checked: '2026-11-30' },
  ],
};

const THREADS_APP: ProviderAppState = {
  ...providerApp('threads', 'none'),
  scopes: [
    'threads_basic',
    'threads_content_publish',
    'threads_manage_replies',
    'threads_manage_insights',
  ],
  setupCaveats: [{ kind: 'app_review', checked: '2026-11-30' }],
};

const FACEBOOK_STEPS = [
  'In Meta for Developers, create an app with the use case "Manage everything on your Page".',
  'In the Dashboard, open "Customize the Manage everything on your Page use case" and add each permission listed below.',
  'Under Facebook Login for Business, open Settings and add the callback URL below as a redirect URI. It must match exactly.',
  "In the app's basic settings, set the Data Deletion Request URL to https://kronaut.example.test/v1/meta/facebook/deletion. Meta asks for it before you can publish the app.",
  "Where the app's login settings offer a deauthorize callback URL, set it to https://kronaut.example.test/v1/meta/facebook/deauthorize.",
  'Copy the app ID and app secret of this Meta app and run the command below on the server.',
];

const THREADS_STEPS = [
  'In Meta for Developers, create an app with the Threads use case.',
  'Under Use cases, open the Threads API use case and add each permission listed below.',
  'In the use case\'s Settings, add the callback URL below under "Client OAuth Settings". It must match exactly.',
  'In the same settings, set the "Deauthorize callback URL" to https://kronaut.example.test/v1/meta/threads/deauthorize and the "Data Deletion Requests URL" to https://kronaut.example.test/v1/meta/threads/deletion.',
  'Under "Add or Remove Threads Test Users", add each Threads account as a Threads Tester. The account accepts the invite in Threads under Account Settings, Website permissions.',
  'Copy the Threads app ID and Threads app secret, not the Meta or Instagram ones, and run the command below on the server.',
];

const GUIDES = [
  {
    name: 'Facebook',
    app: FACEBOOK_APP,
    steps: FACEBOOK_STEPS,
    caveats: [CAVEAT_TEXT.app_review, CAVEAT_TEXT.business_verification],
  },
  { name: 'Threads', app: THREADS_APP, steps: THREADS_STEPS, caveats: [CAVEAT_TEXT.app_review] },
] as const;

describe('Meta setup guides', () => {
  for (const { name, app, steps: expected } of GUIDES) {
    it(`lists the six ${name} steps in order with the callback origin`, async () => {
      expect(steps(await appGuide(app, name))).toEqual(expected);
    });

    it(`shows the ${name} callback URL, scopes and command as code in route order`, async () => {
      const section = await appGuide(app, name);
      expect(codes(section)).toEqual([app.callbackUrl, ...(app.scopes ?? []), app.command]);
    });
  }

  for (const { name, app, caveats } of GUIDES) {
    it(`lists the ${name} caveats with their messages and the checked date`, async () => {
      const items = caveatItems(await appGuide(app, name));
      expect(items).toHaveLength(caveats.length);
      for (const [index, message] of caveats.entries()) {
        const item = items[index] as HTMLElement;
        expect(within(item).getByText(message)).toBeDefined();
        expect(within(item).getByText('Checked Nov 30, 2026')).toBeDefined();
      }
    });
  }
});
