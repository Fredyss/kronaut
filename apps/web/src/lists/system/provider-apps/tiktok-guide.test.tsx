// @vitest-environment happy-dom
import { cleanup, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ProviderAppState } from './queries.ts';
import { appGuide, CAVEAT_TEXT, caveatItems, codes, providerApp, steps } from './testing.tsx';

afterEach(() => {
  cleanup();
});

const NAME = 'TikTok';

const TIKTOK_APP: ProviderAppState = {
  ...providerApp('tiktok', 'none'),
  scopes: ['user.info.basic', 'video.publish'],
  setupCaveats: [{ kind: 'trial_access', checked: '2026-12-07' }],
};

const TIKTOK_STEPS = [
  'On TikTok for Developers, open Manage apps from your profile icon, select "Connect an app" and choose its owner.',
  'Fill in the Basic information. Under Platforms, choose Web and add your Terms of Service, Privacy Policy and Web URLs; TikTok asks you to verify them before review.',
  'Under Products, select "Add products" and add Login Kit and Content Posting API. Turn on Direct Post in the Content Posting API settings.',
  'In Login Kit, add the callback URL below as a Redirect URI.',
  'Under Scopes, add each permission listed below.',
  'Under App review, explain how Kronaut uses each product and scope, upload a demo video, select Save and then "Submit for review".',
  'Copy the Client key and Client secret from Credentials and run the command below on the server.',
  "To make posts public, the app must pass TikTok's Direct Post audit after review. Until then, posts are visible only to their creator and every posting account must be private. Once the app passes the audit, run docker compose run --rm cli kronaut provider-app review tiktok approved on the server so Kronaut offers every privacy level.",
];

describe('TikTok setup guide', () => {
  it('lists exactly the TikTok steps in order', async () => {
    expect(steps(await appGuide(TIKTOK_APP, NAME))).toEqual(TIKTOK_STEPS);
  });

  it('shows the callback URL, both scopes and the command', async () => {
    const section = await appGuide(TIKTOK_APP, NAME);
    expect(codes(section)).toEqual([
      TIKTOK_APP.callbackUrl,
      'user.info.basic',
      'video.publish',
      TIKTOK_APP.command,
    ]);
  });

  it('warns about trial access with the checked date', async () => {
    const items = caveatItems(await appGuide(TIKTOK_APP, NAME));
    expect(items).toHaveLength(1);
    const item = items[0] as HTMLElement;
    expect(within(item).getByText(CAVEAT_TEXT.trial_access)).toBeDefined();
    expect(within(item).getByText('Checked Dec 7, 2026')).toBeDefined();
  });
});
