// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../../app.tsx';
import type { ProviderAppState } from './queries.ts';
import { guideSteps } from './steps.ts';
import { providerApp } from './testing.ts';

afterEach(() => {
  cleanup();
});

const ROOT = resolve(import.meta.dirname, '../../../../../..');
const STATUS = '/v1/workspaces/ws_1/system';
const APPS = '/v1/workspaces/ws_1/system/provider-apps';
const WINDOW = { autoTotal: 0, duplicates: 0, onTimePct: null, unconfirmedPct: null };
const SYSTEM_STATUS = {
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

const APP_REVIEW =
  'Only accounts you own or manage can connect until the network approves the app in its App Review.';
const TEST_MODE_TOKEN_EXPIRY =
  'While the app is in test mode, the network ends sign-ins after a few days and every channel has to reconnect.';
const TRIAL_ACCESS =
  'The network reviews the app before it gives you its ID and secret. After approval the app starts with trial access, and posts it creates are visible only to you until the network upgrades the app.';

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
  'In Google Cloud, create a project and enable the YouTube Data API v3.',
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
    caveats: [TRIAL_ACCESS],
  },
  {
    id: 'youtube',
    name: 'YouTube',
    app: YOUTUBE_APP,
    steps: YOUTUBE_STEPS,
    caveats: [TEST_MODE_TOKEN_EXPIRY, APP_REVIEW],
  },
] as const;

function mount(providers: readonly ProviderAppState[]): void {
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

async function card(name: string): Promise<HTMLElement> {
  const region = await screen.findByRole('region', { name: 'Network apps' });
  await within(region).findByText(name, { selector: 'div' });
  return region;
}

async function guide(app: ProviderAppState, name: string): Promise<HTMLElement> {
  mount([app]);
  const region = await card(name);
  return within(region).getByRole('region', { name });
}

function steps(section: HTMLElement): string[] {
  const list = section.querySelector('ol');
  if (!list) throw new Error('no ordered list');
  return within(list)
    .getAllByRole('listitem')
    .map((item) => item.textContent ?? '');
}

function codes(section: HTMLElement): string[] {
  return Array.from(section.querySelectorAll('code'), (code) => code.textContent ?? '');
}

function caveatItems(section: HTMLElement): HTMLElement[] {
  return within(section)
    .queryAllByRole('listitem')
    .filter((item) => within(item).queryByText(/^Checked /) !== null);
}

describe('LinkedIn, Pinterest and YouTube setup guides', () => {
  for (const { name, app, steps: expected } of GUIDES) {
    it(`lists exactly the ${name} steps in order`, async () => {
      expect(steps(await guide(app, name))).toEqual(expected);
    });

    it(`shows the ${name} callback URL, scopes and command with both copy buttons`, async () => {
      const section = await guide(app, name);
      expect(codes(section)).toEqual([app.callbackUrl, ...(app.scopes ?? []), app.command]);
      expect(within(section).getByText('Callback URL')).toBeDefined();
      expect(within(section).getByText('Permissions Kronaut asks for')).toBeDefined();
      expect(within(section).getByRole('button', { name: 'Copy callback URL' })).toBeDefined();
      expect(within(section).getByRole('button', { name: 'Copy command' })).toBeDefined();
    });
  }

  for (const { name, app, caveats } of GUIDES) {
    it(`lists the ${name} caveats in order, each with the checked date`, async () => {
      const section = await guide(app, name);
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

  it('gives the same steps for any origin, since none of them embeds it', () => {
    for (const { id, steps: expected } of GUIDES) {
      expect(guideSteps(id, 'https://other.example.test:8443'), id).toEqual(expected);
    }
  });
});

const ENGLISH: Readonly<Record<string, string>> = Object.fromEntries(
  GUIDES.flatMap(({ id, steps: list }) =>
    list.map((text, index) => [`system_guide_${id}_step_${index + 1}`, text]),
  ),
);

function catalog(locale: string): Record<string, unknown> {
  const file = resolve(ROOT, `packages/i18n/messages/system/${locale}.json`);
  return JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
}

describe('LinkedIn, Pinterest and YouTube guide copy', () => {
  it('has the sixteen PRD English strings', () => {
    expect(Object.keys(ENGLISH)).toHaveLength(16);
    expect(catalog('en')).toMatchObject(ENGLISH);
  });

  for (const locale of ['sk', 'cs']) {
    it(`has every LinkedIn, Pinterest and YouTube step key translated in ${locale} with no {origin}`, () => {
      const messages = catalog(locale);
      for (const key of Object.keys(ENGLISH)) {
        expect(typeof messages[key], key).toBe('string');
        expect((messages[key] as string).trim(), key).not.toBe('');
        expect(messages[key] as string, key).not.toContain('{origin}');
      }
    });
  }
});
