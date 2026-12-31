// @vitest-environment happy-dom
import { cleanup, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ProviderAppState } from './queries.ts';
import { appGuide, CAVEAT_TEXT, caveatItems, codes, providerApp, steps } from './testing.tsx';

afterEach(() => {
  cleanup();
});

const LINKEDIN_APP = {
  ...providerApp('linkedin', 'none'),
  scopes: ['openid', 'profile', 'w_member_social'],
} satisfies ProviderAppState;

const PINTEREST_APP: ProviderAppState = {
  ...providerApp('pinterest', 'misconfigured'),
  scopes: ['boards:read', 'boards:write', 'pins:read', 'pins:write', 'user_accounts:read'],
  setupCaveats: [{ kind: 'trial_access', checked: '2026-11-30' }],
};

const YOUTUBE_APP: ProviderAppState = {
  ...providerApp('youtube', 'disabled'),
  scopes: [
    'openid',
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube.readonly',
  ],
  setupCaveats: [
    { kind: 'test_mode_token_expiry', checked: '2026-11-30' },
    { kind: 'app_review', checked: '2026-11-30' },
  ],
};

const LINKEDIN_STEPS = [
  "LinkedIn asks for a LinkedIn Page when you create the app. If you have none, create one first. Kronaut still posts to members' personal profiles.",
  'Create the app at linkedin.com/developers/apps/new and choose your Page.',
  'Under Products, add "Sign In with LinkedIn using OpenID Connect" and "Share on LinkedIn".',
  'Under Auth, add the callback URL below as a redirect URL.',
  'Copy the Client ID and Client Secret from Auth and run the command below on the server.',
];

const PINTEREST_STEPS = [
  'Sign in to developers.pinterest.com with a business account that has a verified email, and accept the Developer Terms under My apps.',
  'Select "Connect app" and send the request form. Pinterest reviews it and answers by email; the app ID and secret exist only after approval.',
  'After approval, under My apps, select Manage, then Configure, and add the callback URL below as a redirect URI.',
  'Copy the app ID and app secret and run the command below on the server.',
  'To make Pins visible to everyone, request Standard access with Upgrade under My apps. Pinterest asks for a screen recording of the connect flow.',
];

const YOUTUBE_STEPS = [
  'In Google Cloud, create a project and enable the YouTube Data API v3 and the YouTube Analytics API.',
  'Under Google Auth platform, open Branding and select Get Started. Fill in the app information, choose External as the audience, add your contact information and select Create.',
  'Under Data Access, select "Add or Remove Scopes" and add each permission listed below.',
  'Under Clients, select Create Client, choose Web application, add the callback URL below as an authorized redirect URI and select Create.',
  'Under Audience, select Publish app. While the app is in testing, sign-ins expire after 7 days.',
  'Copy the client ID and client secret of that client and run the command below on the server.',
];

const GUIDES = [
  { id: 'linkedin', name: 'LinkedIn', app: LINKEDIN_APP, steps: LINKEDIN_STEPS, caveats: [] },
  {
    id: 'pinterest',
    name: 'Pinterest',
    app: PINTEREST_APP,
    steps: PINTEREST_STEPS,
    caveats: [CAVEAT_TEXT.trial_access],
  },
  {
    id: 'youtube',
    name: 'YouTube',
    app: YOUTUBE_APP,
    steps: YOUTUBE_STEPS,
    caveats: [CAVEAT_TEXT.test_mode_token_expiry, CAVEAT_TEXT.app_review],
  },
] as const;

describe('LinkedIn, Pinterest and YouTube setup guides', () => {
  for (const { name, app, steps: expected } of GUIDES) {
    it(`lists exactly the ${name} steps in order`, async () => {
      expect(steps(await appGuide(app, name))).toEqual(expected);
    });

    it(`shows the ${name} callback URL, scopes and command with both copy buttons`, async () => {
      const section = await appGuide(app, name);
      expect(codes(section)).toEqual([app.callbackUrl, ...(app.scopes ?? []), app.command]);
      expect(within(section).getByText('Callback URL')).toBeDefined();
      expect(within(section).getByText('Permissions Kronaut asks for')).toBeDefined();
      expect(within(section).getByRole('button', { name: 'Copy callback URL' })).toBeDefined();
      expect(within(section).getByRole('button', { name: 'Copy command' })).toBeDefined();
    });
  }

  for (const { name, app, caveats } of GUIDES) {
    it(`lists the ${name} caveats in order, each with the checked date`, async () => {
      const section = await appGuide(app, name);
      const items = caveatItems(section);
      expect(items).toHaveLength(caveats.length);
      for (const [index, message] of caveats.entries()) {
        const item = items[index] as HTMLElement;
        expect(within(item).getByText(message)).toBeDefined();
        expect(within(item).getByText('Checked Nov 30, 2026')).toBeDefined();
      }
      const heading = within(section).queryByText('Before you start');
      expect(heading === null).toBe(caveats.length === 0);
    });
  }
});
