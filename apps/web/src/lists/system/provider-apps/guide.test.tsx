// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ProviderAppState } from './queries.ts';
import {
  appGuide,
  CAVEAT_TEXT,
  caveatItems,
  codes,
  guide,
  INSTAGRAM_APP,
  INSTAGRAM_STEPS,
  mount,
  PROVIDER_APPS,
  type SetupCaveatKind,
  steps,
  X_APP,
  X_STEPS,
} from './testing.tsx';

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

const CALLBACK = 'https://kronaut.example.test/v1/oauth/instagram/callback';
const HINT =
  'Run it in the folder with compose.yaml, with the secret in the environment variable the command names. The command never contains the secret.';

async function instagramGuide(app: ProviderAppState = INSTAGRAM_APP): Promise<HTMLElement> {
  return appGuide(app, 'Instagram');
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
  it("shows only the selected network's guide, with a way back to all networks", async () => {
    mount(PROVIDER_APPS, 'x_com');
    await guide('X');
    expect(screen.getAllByRole('heading', { name: 'Set up the app' })).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'All networks' }).getAttribute('href')).toBe(
      '/settings/networks',
    );
  });

  it('says so for a network without a guide', async () => {
    mount(PROVIDER_APPS, 'telegram');
    expect(await screen.findByText('This network has no setup guide.')).toBeDefined();
    expect(screen.queryByRole('heading', { name: 'Set up the app' })).toBeNull();
  });

  it('leads from an active app to Channels and to Own apps', async () => {
    mount(PROVIDER_APPS, 'x_com');
    await guide('X');
    const region = screen.getAllByRole('region', { name: 'X' })[0] as HTMLElement;
    expect(within(region).getByText('Set up')).toBeDefined();
    expect(within(region).getByText('Workspaces can register their own app.')).toBeDefined();
    const href = (name: string) => within(region).getByRole('link', { name }).getAttribute('href');
    expect(href('Connect a channel')).toBe('/channels');
    expect(href('Open Own apps')).toBe('/settings/workspace-apps');
  });

  it('offers neither link while the app is not set up and workspaces cannot bring one', async () => {
    mount(PROVIDER_APPS, 'youtube');
    await guide('YouTube');
    expect(screen.getByText('Not set up')).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Connect a channel' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Open Own apps' })).toBeNull();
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
    mount(PROVIDER_APPS, 'x_com');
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
    mount(PROVIDER_APPS, 'x_com');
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
      expect(
        within(item).getByText(
          kind === 'login_availability' ? 'Checked Dec 29, 2026' : 'Checked Oct 23, 2026',
        ),
      ).toBeDefined();
    }
  });

  it('shows the X paid usage caveat with its date', async () => {
    mount(PROVIDER_APPS, 'x_com');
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

  it('orders caveats, steps, callback, scopes, then command with hint and copy button', async () => {
    const section = await instagramGuide();
    const [callbackCode, , , , , commandCode] = Array.from(section.querySelectorAll('code'));
    const nodes = [
      within(section).getByText('Before you start'),
      section.querySelector('ol') as Node,
      within(section).getByText('Callback URL'),
      callbackCode as Node,
      within(section).getByRole('button', { name: 'Copy callback URL' }),
      within(section).getByText('Permissions Kronaut asks for'),
      within(section).getByText('Register the app on the server'),
      commandCode as Node,
      within(section).getByText(HINT),
      within(section).getByRole('button', { name: 'Copy command' }),
    ];
    expect(inOrder(nodes)).toBe(true);
  });

  it('shows the client id placeholder only inside the command code', async () => {
    const region = await instagramGuide();
    const command = within(region).getByText(INSTAGRAM_APP.command, { selector: 'code' });
    expect(region.textContent?.split('<instagram app id>')).toHaveLength(2);
    expect(command.textContent?.split('<instagram app id>')).toHaveLength(2);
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
    mount(PROVIDER_APPS, 'x_com');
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
