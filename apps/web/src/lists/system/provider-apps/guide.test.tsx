// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App, createApp } from '../../../app.tsx';
import type { ProviderAppState } from './queries.ts';
import { INSTAGRAM_APP, INSTAGRAM_STEPS, PROVIDER_APPS, X_APP, X_STEPS } from './testing.ts';

const CLIPBOARD = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

function stubClipboard(value: unknown): void {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value });
}

function restoreClipboard(): void {
  if (CLIPBOARD === undefined) {
    Reflect.deleteProperty(navigator, 'clipboard');
    return;
  }
  Object.defineProperty(navigator, 'clipboard', CLIPBOARD);
}

afterEach(() => {
  for (const button of screen.queryAllByRole('button', { name: 'Dismiss' })) {
    fireEvent.click(button);
  }
  cleanup();
  restoreClipboard();
});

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

const CALLBACK = 'https://kronaut.example.test/v1/oauth/instagram/callback';
const HINT =
  'Run it in the folder with compose.yaml, with the secret in the environment variable the command names. The command never contains the secret.';

type SetupCaveatKind = ProviderAppState['setupCaveats'][number]['kind'];

const CAVEAT_TEXT: Readonly<Record<SetupCaveatKind, string>> = {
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
    "The network may not offer its login product to a newly created app. Check that your app's setup still offers it before you go on.",
  trial_access:
    'The network reviews the app before it gives you its ID and secret. After approval the app starts with trial access, and posts it creates are visible only to you until the network upgrades the app.',
};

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

async function card(): Promise<HTMLElement> {
  const region = await screen.findByRole('region', { name: 'Network apps' });
  await within(region).findByText('Instagram', { selector: 'div' });
  return region;
}

async function guide(name: string): Promise<HTMLElement> {
  const region = await card();
  return within(region).getByRole('region', { name });
}

async function instagramGuide(app: ProviderAppState = INSTAGRAM_APP): Promise<HTMLElement> {
  mount([app]);
  return guide('Instagram');
}

function row(region: HTMLElement, name: string): HTMLElement {
  const title = within(region).getByText(name, { selector: 'div' });
  const element = title.parentElement?.parentElement;
  if (!element) throw new Error(`no row for ${name}`);
  return element;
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

function follows(first: Node, second: Node): boolean {
  return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

function inOrder(nodes: readonly Node[]): boolean {
  return nodes.every((node, index) => index === 0 || follows(nodes[index - 1] as Node, node));
}

async function toastRole(message: string): Promise<string | null | undefined> {
  const text = await screen.findByText(message);
  return text.closest('[role]')?.getAttribute('role');
}

describe('provider setup guides', () => {
  it('shows a guide under the Bluesky, Instagram, X and YouTube rows, right after each row', async () => {
    mount(PROVIDER_APPS);
    const region = await card();
    const bluesky = within(region).getByRole('region', { name: 'Bluesky' });
    const instagram = within(region).getByRole('region', { name: 'Instagram' });
    const x = within(region).getByRole('region', { name: 'X' });
    const youtube = within(region).getByRole('region', { name: 'YouTube' });
    expect(within(region).getAllByRole('heading', { name: 'Set up the app' })).toHaveLength(4);
    expect(row(region, 'Bluesky').nextElementSibling).toBe(bluesky);
    expect(row(region, 'Instagram').nextElementSibling).toBe(instagram);
    expect(row(region, 'X').nextElementSibling).toBe(x);
    expect(row(region, 'YouTube').nextElementSibling).toBe(youtube);
  });

  it('heads each guide with "Set up the app" as an h4', async () => {
    const section = await instagramGuide();
    const heading = within(section).getByRole('heading', { name: 'Set up the app' });
    expect(heading.tagName).toBe('H4');
  });

  it('lists the six Instagram steps in order with the callback origin in step 4', async () => {
    const section = await instagramGuide();
    expect(steps(section)).toEqual(INSTAGRAM_STEPS);
  });

  it('lists the three X steps in order', async () => {
    mount(PROVIDER_APPS);
    await card();
    expect(steps(await guide('X'))).toEqual(X_STEPS);
  });

  it('shows the callback URL, the scopes and the command as code in route order', async () => {
    const section = await instagramGuide();
    expect(codes(section)).toEqual([
      CALLBACK,
      ...(INSTAGRAM_APP.scopes ?? []),
      INSTAGRAM_APP.command,
    ]);
    expect(within(section).getByText('Callback URL')).toBeDefined();
    expect(within(section).getByText('Permissions Kronaut asks for')).toBeDefined();
    expect(within(section).getByText('Register the app on the server')).toBeDefined();
    expect(within(section).getByText(HINT)).toBeDefined();
    for (const scope of INSTAGRAM_APP.scopes ?? []) {
      expect(within(section).getByText(scope, { selector: 'code' }).closest('li')).not.toBeNull();
    }
  });

  it('shows the X scopes and command exactly as the route returned them', async () => {
    mount(PROVIDER_APPS);
    await card();
    expect(codes(await guide('X'))).toEqual([
      X_APP.callbackUrl,
      ...(X_APP.scopes ?? []),
      X_APP.command,
    ]);
  });

  for (const scopes of [null, []]) {
    it(`omits the permissions block when scopes is ${JSON.stringify(scopes)}`, async () => {
      const section = await instagramGuide({ ...INSTAGRAM_APP, scopes });
      expect(within(section).queryByText('Permissions Kronaut asks for')).toBeNull();
      expect(codes(section)).toEqual([CALLBACK, INSTAGRAM_APP.command]);
    });
  }

  it('lists each caveat with its message and the checked date', async () => {
    const section = await instagramGuide();
    expect(within(section).getByText('Before you start')).toBeDefined();
    const items = caveatItems(section);
    const kinds = ['login_availability', 'app_review', 'business_verification'] as const;
    expect(items).toHaveLength(kinds.length);
    for (const [index, kind] of kinds.entries()) {
      const item = items[index] as HTMLElement;
      expect(within(item).getByText(CAVEAT_TEXT[kind])).toBeDefined();
      expect(within(item).getByText('Checked Oct 23, 2026')).toBeDefined();
    }
  });

  it('shows the X paid usage caveat with its date', async () => {
    mount(PROVIDER_APPS);
    await card();
    const items = caveatItems(await guide('X'));
    expect(items).toHaveLength(1);
    expect(within(items[0] as HTMLElement).getByText(CAVEAT_TEXT.paid_usage)).toBeDefined();
    expect(within(items[0] as HTMLElement).getByText('Checked Nov 23, 2026')).toBeDefined();
  });

  it('gives every caveat kind its own message', async () => {
    const kinds = Object.keys(CAVEAT_TEXT) as SetupCaveatKind[];
    const section = await instagramGuide({
      ...INSTAGRAM_APP,
      setupCaveats: kinds.map((kind) => ({ kind, checked: '2026-10-23' })),
    });
    const items = caveatItems(section);
    expect(items).toHaveLength(kinds.length);
    for (const [index, kind] of kinds.entries()) {
      expect(within(items[index] as HTMLElement).getByText(CAVEAT_TEXT[kind])).toBeDefined();
    }
  });

  it('omits the caveats section when there are none', async () => {
    const section = await instagramGuide({ ...INSTAGRAM_APP, setupCaveats: [] });
    expect(within(section).queryByText('Before you start')).toBeNull();
    expect(within(section).queryByText(/^Checked /)).toBeNull();
    expect(within(section).getByText('Permissions Kronaut asks for')).toBeDefined();
  });

  it('orders steps, callback, scopes, caveats, then command with hint and copy button', async () => {
    const section = await instagramGuide();
    const [callbackCode, , , , , commandCode] = Array.from(section.querySelectorAll('code'));
    const nodes = [
      section.querySelector('ol') as Node,
      within(section).getByText('Callback URL'),
      callbackCode as Node,
      within(section).getByRole('button', { name: 'Copy callback URL' }),
      within(section).getByText('Permissions Kronaut asks for'),
      within(section).getByText('Before you start'),
      within(section).getByText('Register the app on the server'),
      commandCode as Node,
      within(section).getByText(HINT),
      within(section).getByRole('button', { name: 'Copy command' }),
    ];
    expect(inOrder(nodes)).toBe(true);
  });

  it('shows the client id placeholder only inside the command code', async () => {
    mount(PROVIDER_APPS);
    const region = await card();
    const command = within(region).getByText(INSTAGRAM_APP.command, { selector: 'code' });
    expect(region.textContent?.split('<instagram app id>')).toHaveLength(2);
    expect(command.textContent?.split('<instagram app id>')).toHaveLength(2);
    expect(region.textContent?.split('<x oauth 2.0 client id>')).toHaveLength(2);
  });
});

describe('guide copy buttons', () => {
  for (const [label, text] of [
    ['Copy callback URL', CALLBACK],
    ['Copy command', INSTAGRAM_APP.command],
  ] as const) {
    it(`"${label}" writes exactly the shown text and confirms with a status toast`, async () => {
      const writeText = vi.fn((_text: string) => Promise.resolve());
      stubClipboard({ writeText });
      const section = await instagramGuide();
      fireEvent.click(within(section).getByRole('button', { name: label }));
      expect(await toastRole('Copied.')).toBe('status');
      expect(writeText.mock.calls).toEqual([[text]]);
      expect(screen.queryByText("Couldn't copy.")).toBeNull();
    });
  }

  it('copies the X command from the X guide', async () => {
    const writeText = vi.fn((_text: string) => Promise.resolve());
    stubClipboard({ writeText });
    mount(PROVIDER_APPS);
    await card();
    fireEvent.click(within(await guide('X')).getByRole('button', { name: 'Copy command' }));
    await waitFor(() => expect(writeText.mock.calls).toEqual([[X_APP.command]]));
  });

  it('shows an alert toast when writeText rejects', async () => {
    const writeText = vi.fn((_text: string) => Promise.reject(new Error('denied')));
    stubClipboard({ writeText });
    const section = await instagramGuide();
    fireEvent.click(within(section).getByRole('button', { name: 'Copy command' }));
    expect(await toastRole("Couldn't copy.")).toBe('alert');
    expect(writeText.mock.calls).toEqual([[INSTAGRAM_APP.command]]);
    expect(screen.queryByText('Copied.')).toBeNull();
  });

  it('shows an alert toast when the clipboard is missing', async () => {
    stubClipboard(undefined);
    const section = await instagramGuide();
    fireEvent.click(within(section).getByRole('button', { name: 'Copy callback URL' }));
    expect(await toastRole("Couldn't copy.")).toBe('alert');
    expect(screen.queryByText('Copied.')).toBeNull();
  });
});
