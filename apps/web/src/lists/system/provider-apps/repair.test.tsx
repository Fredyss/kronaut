// @vitest-environment happy-dom
import { cleanup, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { appGuide, codes, mount, providerApp } from './testing.tsx';

afterEach(cleanup);

const REPAIR = 'Fix this app';
const REPLACE = 'Replace the secret';
const REMOVE = 'Remove the app';

function section(name: string): HTMLElement | null {
  return screen.queryByRole('region', { name });
}

describe('fixing a server app', () => {
  it('shows the replace command above the guide of an app that needs fixing', async () => {
    const guide = await appGuide(providerApp('youtube', 'misconfigured'), 'YouTube');
    const repair = section(REPAIR) as HTMLElement;
    expect(within(repair).getByText(/^The network refused this server's app\./)).toBeDefined();
    expect(codes(repair)).toEqual(['kronaut provider-app replace-secret youtube']);
    expect(repair.compareDocumentPosition(guide) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
    expect(section(REPLACE)).toBeNull();
  });

  it('sends a Bluesky app that needs fixing back to the register command', async () => {
    await appGuide(providerApp('bluesky', 'misconfigured'), 'Bluesky');
    const repair = section(REPAIR) as HTMLElement;
    expect(within(repair).getByText(/Run the command below again\. Then check/)).toBeDefined();
    expect(codes(repair)).toEqual([]);
  });

  it('sends a Bluesky app without an active signing key back to the register command', async () => {
    await appGuide({ ...providerApp('bluesky', 'active'), signingKeyReady: false }, 'Bluesky');
    expect(screen.getByText('Setup not finished')).toBeDefined();
    expect(screen.queryByText('Set up')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Connect a channel' })).toBeNull();
    const repair = section(REPAIR) as HTMLElement;
    expect(
      within(repair).getByText(/Run the command below again\. It sets up the key\.$/),
    ).toBeDefined();
    expect(codes(repair)).toEqual([]);
  });

  it('offers to replace the secret of a working app', async () => {
    await appGuide(providerApp('youtube', 'active'), 'YouTube');
    expect(codes(section(REPLACE) as HTMLElement)).toEqual([
      'kronaut provider-app replace-secret youtube',
    ]);
    expect(section(REPAIR)).toBeNull();
  });

  it.each([
    ['none', 'youtube', 'YouTube'],
    ['disabled', 'youtube', 'YouTube'],
    ['active', 'bluesky', 'Bluesky'],
  ] as const)('shows neither for a %s %s app', async (state, provider, name) => {
    await appGuide(providerApp(provider, state), name);
    expect(section(REPAIR)).toBeNull();
    expect(section(REPLACE)).toBeNull();
  });
});

describe('removing a server app', () => {
  it.each([
    ['active', 'youtube', 'YouTube'],
    ['misconfigured', 'youtube', 'YouTube'],
    ['disabled', 'youtube', 'YouTube'],
    ['active', 'bluesky', 'Bluesky'],
  ] as const)('offers the command for a %s %s app', async (state, provider, name) => {
    await appGuide(providerApp(provider, state), name);
    const remove = section(REMOVE) as HTMLElement;
    expect(codes(remove)).toEqual([`kronaut provider-app remove ${provider}`]);
    expect(within(remove).getByText('Run it in the folder with compose.yaml.')).toBeDefined();
  });

  it('offers nothing while no app is registered', async () => {
    await appGuide(providerApp('youtube', 'none'), 'YouTube');
    expect(section(REMOVE)).toBeNull();
  });
});

describe('command hint', () => {
  it.each([
    ['bluesky', 'Bluesky', 'Run it in the folder with compose.yaml.'],
    ['youtube', 'YouTube', /with the secret in the environment variable/],
  ] as const)('mentions a secret only where there is one: %s', async (provider, name, hint) => {
    const guide = await appGuide(providerApp(provider, 'none'), name);
    expect(within(guide).getByText(hint)).toBeDefined();
  });
});

describe('link to the developer site', () => {
  it.each([
    ['facebook', 'Open Meta for Developers', 'https://developers.facebook.com/apps'],
    ['instagram', 'Open Meta for Developers', 'https://developers.facebook.com/apps'],
    ['threads', 'Open Meta for Developers', 'https://developers.facebook.com/apps'],
    ['discord', 'Open Discord Developer Portal', 'https://discord.com/developers/applications'],
    ['discord_bot', 'Open Discord Developer Portal', 'https://discord.com/developers/applications'],
    ['linkedin', 'Open LinkedIn Developers', 'https://www.linkedin.com/developers/apps'],
    ['pinterest', 'Open Pinterest Developers', 'https://developers.pinterest.com/apps/'],
    ['tiktok', 'Open TikTok for Developers', 'https://developers.tiktok.com/apps'],
    ['x_com', 'Open X Developer Console', 'https://console.x.com'],
    ['youtube', 'Open Google Cloud Console', 'https://console.cloud.google.com/'],
  ])('opens the site of %s in a new tab', async (provider, name, href) => {
    mount([providerApp(provider, 'none')], provider);
    const link = await screen.findByRole('link', { name });
    expect(link.getAttribute('href')).toBe(href);
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noreferrer');
  });

  it('has none for Bluesky, which needs no developer app', async () => {
    await appGuide(providerApp('bluesky', 'none'), 'Bluesky');
    expect(screen.queryByRole('link', { name: /^Open / })).toBeNull();
  });
});
