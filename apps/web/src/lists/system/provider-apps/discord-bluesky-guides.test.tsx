// @vitest-environment happy-dom
import { cleanup, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ProviderAppState } from './queries.ts';
import { guideShowsCallback } from './steps.ts';
import { appGuide, codes, providerApp, steps } from './testing.tsx';

afterEach(() => {
  cleanup();
});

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

describe('Discord and Discord bot setup guides', () => {
  for (const { name, app, steps: expected } of CALLBACK_GUIDES) {
    it(`lists exactly the ${name} steps in order`, async () => {
      expect(steps(await appGuide(app, name))).toEqual(expected);
    });

    it(`shows the ${name} callback URL, scopes and command with both copy buttons and no caveats`, async () => {
      const section = await appGuide(app, name);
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
    expect(steps(await appGuide(BLUESKY_APP, 'Bluesky'))).toEqual(BLUESKY_STEPS);
  });

  it('shows the scopes and command but no callback URL block', async () => {
    const section = await appGuide(BLUESKY_APP, 'Bluesky');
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
    ['not_a_network', true],
  ] as const) {
    it(`is ${expected} for "${provider}"`, () => {
      expect(guideShowsCallback(provider)).toBe(expected);
    });
  }
});
