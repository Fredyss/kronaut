// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../../app.tsx';
import type { ProviderAppState } from './queries.ts';
import { guideShowsCallback } from './steps.ts';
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

const DISCORD_APP: ProviderAppState = {
  ...providerApp('discord', 'none'),
  scopes: ['webhook.incoming', 'guilds'],
};

const DISCORD_BOT_APP: ProviderAppState = {
  ...providerApp('discord_bot', 'misconfigured'),
  scopes: ['bot'],
};

const BLUESKY_APP: ProviderAppState = {
  ...providerApp('bluesky', 'disabled'),
  scopes: ['atproto', 'transition:generic'],
};

const DISCORD_STEPS = [
  'In the Discord Developer Portal, select "Create App", name the application and select Create.',
  'Under OAuth2, add the callback URL below to Redirects.',
  'Copy the Client ID and Client Secret from OAuth2 and run the command below on the server.',
];

const DISCORD_BOT_STEPS = [
  'Use the same application as the Discord channel, or create one in the Discord Developer Portal with "Create App".',
  "Under OAuth2, add the callback URL below to Redirects. It differs from the Discord channel's callback URL, so an application used for both has both.",
  'Under Bot, select "Reset Token" and copy the token. In the bot\'s settings, require the OAuth2 code grant. Kronaut asks for the bot\'s channel permissions itself when someone adds it.',
  'Copy the Client ID and Client Secret from OAuth2 and run the command below on the server, with the token in DISCORD_BOT_TOKEN.',
];

const BLUESKY_STEPS = [
  "Bluesky needs no developer app: the network reads Kronaut's client description from this server. KRONAUT_PUBLIC_URL must be a public HTTPS address with no port number. Run the command below on the server.",
];

const CALLBACK_GUIDES = [
  { name: 'Discord', app: DISCORD_APP, steps: DISCORD_STEPS },
  { name: 'Discord (bot)', app: DISCORD_BOT_APP, steps: DISCORD_BOT_STEPS },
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

describe('Discord and Discord bot setup guides', () => {
  for (const { name, app, steps: expected } of CALLBACK_GUIDES) {
    it(`lists exactly the ${name} steps in order`, async () => {
      expect(steps(await guide(app, name))).toEqual(expected);
    });

    it(`shows the ${name} callback URL, scopes and command with both copy buttons and no caveats`, async () => {
      const section = await guide(app, name);
      expect(codes(section)).toEqual([app.callbackUrl, ...(app.scopes ?? []), app.command]);
      expect(within(section).getByText('Callback URL')).toBeDefined();
      expect(within(section).getByRole('button', { name: 'Copy callback URL' })).toBeDefined();
      expect(within(section).getByRole('button', { name: 'Copy command' })).toBeDefined();
      expect(within(section).queryByText('Before you start')).toBeNull();
    });
  }
});

describe('Bluesky setup guide', () => {
  it('lists exactly the one Bluesky step', async () => {
    expect(steps(await guide(BLUESKY_APP, 'Bluesky'))).toEqual(BLUESKY_STEPS);
  });

  it('shows the scopes and command but no callback URL block', async () => {
    const section = await guide(BLUESKY_APP, 'Bluesky');
    expect(codes(section)).toEqual(['atproto', 'transition:generic', BLUESKY_APP.command]);
    expect(within(section).queryByText('Callback URL')).toBeNull();
    expect(within(section).queryByRole('button', { name: 'Copy callback URL' })).toBeNull();
    expect(section.textContent).not.toContain(BLUESKY_APP.callbackUrl);
    expect(within(section).getByText('Permissions Kronaut asks for')).toBeDefined();
    expect(within(section).getByText('Register the app on the server')).toBeDefined();
    expect(within(section).getByRole('button', { name: 'Copy command' })).toBeDefined();
    expect(within(section).queryByText('Before you start')).toBeNull();
  });
});

describe('guideShowsCallback', () => {
  for (const [provider, expected] of [
    ['bluesky', false],
    ['instagram', true],
    ['x_com', true],
    ['discord', true],
    ['discord_bot', true],
    ['facebook', true],
    ['threads', true],
    ['youtube', true],
    ['Bluesky', true],
    ['', true],
    ['not_a_network', true],
  ] as const) {
    it(`is ${expected} for "${provider}"`, () => {
      expect(guideShowsCallback(provider)).toBe(expected);
    });
  }
});

const ENGLISH: Readonly<Record<string, string>> = {
  system_guide_bluesky_step_1: BLUESKY_STEPS[0] as string,
  system_guide_discord_step_1: DISCORD_STEPS[0] as string,
  system_guide_discord_step_2: DISCORD_STEPS[1] as string,
  system_guide_discord_step_3: DISCORD_STEPS[2] as string,
  system_guide_discord_bot_step_1: DISCORD_BOT_STEPS[0] as string,
  system_guide_discord_bot_step_2: DISCORD_BOT_STEPS[1] as string,
  system_guide_discord_bot_step_3: DISCORD_BOT_STEPS[2] as string,
  system_guide_discord_bot_step_4: DISCORD_BOT_STEPS[3] as string,
};

function catalog(locale: string): Record<string, unknown> {
  const file = resolve(ROOT, `packages/i18n/messages/system/${locale}.json`);
  return JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
}

describe('Discord and Bluesky guide copy', () => {
  it('has the PRD English strings', () => {
    expect(catalog('en')).toMatchObject(ENGLISH);
  });

  for (const locale of ['sk', 'cs']) {
    it(`has every Discord and Bluesky step key translated in ${locale} with no {origin}`, () => {
      const messages = catalog(locale);
      for (const key of Object.keys(ENGLISH)) {
        expect(typeof messages[key], key).toBe('string');
        expect((messages[key] as string).trim(), key).not.toBe('');
        expect(messages[key] as string, key).not.toContain('{origin}');
      }
    });
  }
});
