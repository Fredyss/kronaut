// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../../app.tsx';
import type { ProviderAppState } from './queries.ts';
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
const BUSINESS_VERIFICATION =
  'To take the app live, the network asks for a business that has passed its Business Verification.';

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
    caveats: [APP_REVIEW, BUSINESS_VERIFICATION],
  },
  { name: 'Threads', app: THREADS_APP, steps: THREADS_STEPS, caveats: [APP_REVIEW] },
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

describe('Meta setup guides', () => {
  for (const { name, app, steps: expected } of GUIDES) {
    it(`lists the six ${name} steps in order with the callback origin`, async () => {
      expect(steps(await guide(app, name))).toEqual(expected);
    });

    it(`shows the ${name} callback URL, scopes and command as code in route order`, async () => {
      const section = await guide(app, name);
      expect(codes(section)).toEqual([app.callbackUrl, ...(app.scopes ?? []), app.command]);
    });
  }

  for (const { name, app, caveats } of GUIDES) {
    it(`lists the ${name} caveats with their messages and the checked date`, async () => {
      const items = caveatItems(await guide(app, name));
      expect(items).toHaveLength(caveats.length);
      for (const [index, message] of caveats.entries()) {
        const item = items[index] as HTMLElement;
        expect(within(item).getByText(message)).toBeDefined();
        expect(within(item).getByText('Checked Nov 30, 2026')).toBeDefined();
      }
    });
  }

  it('builds the Meta endpoint URLs from the callback URL origin', async () => {
    const origin = 'https://other.example.test:8443';
    const facebook = await guide(
      { ...FACEBOOK_APP, callbackUrl: `${origin}/v1/oauth/facebook/callback` },
      'Facebook',
    );
    const [, , , deletion, deauthorize] = steps(facebook);
    expect(deletion).toContain(`to ${origin}/v1/meta/facebook/deletion. `);
    expect(deauthorize).toContain(`to ${origin}/v1/meta/facebook/deauthorize.`);
    cleanup();
    const threads = await guide(
      { ...THREADS_APP, callbackUrl: `${origin}/v1/oauth/threads/callback` },
      'Threads',
    );
    expect(steps(threads)[3]).toBe(
      `In the same settings, set the "Deauthorize callback URL" to ${origin}/v1/meta/threads/deauthorize and the "Data Deletion Requests URL" to ${origin}/v1/meta/threads/deletion.`,
    );
  });
});

const ENGLISH: Readonly<Record<string, string>> = {
  system_guide_facebook_step_1: FACEBOOK_STEPS[0] as string,
  system_guide_facebook_step_2: FACEBOOK_STEPS[1] as string,
  system_guide_facebook_step_3: FACEBOOK_STEPS[2] as string,
  system_guide_facebook_step_4:
    "In the app's basic settings, set the Data Deletion Request URL to {origin}/v1/meta/facebook/deletion. Meta asks for it before you can publish the app.",
  system_guide_facebook_step_5:
    "Where the app's login settings offer a deauthorize callback URL, set it to {origin}/v1/meta/facebook/deauthorize.",
  system_guide_facebook_step_6: FACEBOOK_STEPS[5] as string,
  system_guide_threads_step_1: THREADS_STEPS[0] as string,
  system_guide_threads_step_2: THREADS_STEPS[1] as string,
  system_guide_threads_step_3: THREADS_STEPS[2] as string,
  system_guide_threads_step_4:
    'In the same settings, set the "Deauthorize callback URL" to {origin}/v1/meta/threads/deauthorize and the "Data Deletion Requests URL" to {origin}/v1/meta/threads/deletion.',
  system_guide_threads_step_5: THREADS_STEPS[4] as string,
  system_guide_threads_step_6: THREADS_STEPS[5] as string,
};

const ORIGIN_COUNTS: Readonly<Record<string, number>> = {
  system_guide_facebook_step_4: 1,
  system_guide_facebook_step_5: 1,
  system_guide_threads_step_4: 2,
};

function catalog(locale: string): Record<string, unknown> {
  const file = resolve(ROOT, `packages/i18n/messages/system/${locale}.json`);
  return JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>;
}

describe('Meta guide copy', () => {
  it('has the PRD English strings', () => {
    expect(catalog('en')).toMatchObject(ENGLISH);
  });

  for (const locale of ['sk', 'cs']) {
    it(`has every Meta step key translated in ${locale}`, () => {
      const messages = catalog(locale);
      for (const key of Object.keys(ENGLISH)) {
        expect(typeof messages[key], key).toBe('string');
        expect((messages[key] as string).trim(), key).not.toBe('');
      }
    });
  }

  for (const locale of ['en', 'sk', 'cs']) {
    it(`keeps the {origin} parameter in ${locale}`, () => {
      const messages = catalog(locale);
      for (const key of Object.keys(ENGLISH)) {
        const count = String(messages[key]).split('{origin}').length - 1;
        expect(count, key).toBe(ORIGIN_COUNTS[key] ?? 0);
      }
    });
  }
});
