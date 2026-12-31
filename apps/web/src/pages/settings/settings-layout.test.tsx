// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';

afterEach(cleanup);

const SENTENCE = 'Network app setup guides need your email in KRONAUT_INSTANCE_ADMINS.';
const GUIDE = 'https://github.com/Fredyss/kronaut/blob/main/docs/guides/self-hosting.md#4-start';
const POLICY = '/v1/workspaces/ws_1/approval-policy';
const VALUES = {
  mode: 'required',
  requiredApprovals: 1,
  allowSelfApproval: false,
  allowReviewerLinks: false,
  rescheduleToleranceMin: 0,
};

interface Flags {
  readonly instanceAdmin?: boolean;
  readonly instanceAdminsConfigured?: boolean;
  readonly sourceUrl?: string;
}

function me(role: string, flags: Flags) {
  return {
    user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
    ...flags,
    workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
    closedWorkspaces: [],
  };
}

function reply(path: string, body: object): Response {
  if (path === '/v1/me') return Response.json(body);
  if (path === POLICY) {
    return Response.json({
      workspace: { brandId: null, ...VALUES, version: 1, updatedAt: '2026-10-24T07:00:00.000Z' },
      brands: [],
      effective: VALUES,
    });
  }
  return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
}

function mount(path: string, body: object): string[] {
  const paths: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const pathname = new URL((input as Request).url).pathname;
      paths.push(pathname);
      return reply(pathname, body);
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: [path] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  return paths;
}

function startsWithSentence(_content: string, element: Element | null): boolean {
  return element?.tagName === 'P' && (element.textContent ?? '').startsWith(SENTENCE);
}

function queryHints(): HTMLElement[] {
  return screen.queryAllByText(startsWithSentence);
}

const PAGES = [
  '/settings/account',
  '/settings/approvals',
  '/settings/tags',
  '/settings/api-keys',
  '/settings/system',
];

warmUp(async () => {
  mount('/settings/tags', me('owner', { instanceAdmin: false, instanceAdminsConfigured: false }));
  await screen.findByText(startsWithSentence, {}, COLD);
});

describe('instance admins hint', () => {
  for (const role of ['owner', 'admin']) {
    for (const page of PAGES) {
      it(`shows the hint to an ${role} on ${page} while no instance admin is set`, async () => {
        const paths = mount(
          page,
          me(role, { instanceAdmin: false, instanceAdminsConfigured: false }),
        );
        const hint = await screen.findByText(startsWithSentence);
        expect(queryHints()).toHaveLength(1);
        expect(hint.textContent).toBe(`${SENTENCE} Self-hosting guide`);
        const nav = screen.getByRole('navigation', { name: 'Settings sections' });
        expect(nav.nextElementSibling).toBe(hint);

        const link = within(hint).getByRole('link', { name: 'Self-hosting guide' });
        expect(link.getAttribute('href')).toBe(GUIDE);
        expect(link.getAttribute('target')).toBe('_blank');
        expect(link.getAttribute('rel')).toBe('noreferrer');

        expect(within(nav).queryByRole('link', { name: 'System' })).toBeNull();
        expect(paths.some((p) => p.includes('/system'))).toBe(false);
      });
    }
  }

  for (const role of ['editor', 'contributor', 'viewer', 'client']) {
    it(`hides the hint from a ${role}`, async () => {
      mount(
        '/settings/approvals',
        me(role, { instanceAdmin: false, instanceAdminsConfigured: false }),
      );
      expect(
        await screen.findByText('Only owners and admins can change these settings.'),
      ).toBeDefined();
      expect(queryHints()).toHaveLength(0);
    });
  }

  it('hides the hint from an owner once instance admins are set', async () => {
    mount(
      '/settings/account',
      me('owner', { instanceAdmin: false, instanceAdminsConfigured: true }),
    );
    expect(await screen.findByRole('link', { name: 'Tags' })).toBeDefined();
    expect(queryHints()).toHaveLength(0);
  });

  it('hides the hint from an instance admin', async () => {
    mount(
      '/settings/account',
      me('owner', { instanceAdmin: true, instanceAdminsConfigured: true }),
    );
    expect(await screen.findByRole('link', { name: 'System' })).toBeDefined();
    expect(queryHints()).toHaveLength(0);
  });

  it('hides the hint when the account answer has no such field', async () => {
    mount('/settings/account', me('owner', { instanceAdmin: false }));
    expect(await screen.findByRole('link', { name: 'Tags' })).toBeDefined();
    expect(queryHints()).toHaveLength(0);
  });
});

describe('workspace data section', () => {
  it('is there for an owner', async () => {
    mount('/settings/account', me('owner', {}));
    const link = await screen.findByRole('link', { name: 'Workspace data' });
    expect(link.getAttribute('href')).toBe('/settings/workspace-data');
  });

  it('is not there for an admin', async () => {
    mount('/settings/account', me('admin', {}));
    expect(await screen.findByRole('link', { name: 'Tags' })).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Workspace data' })).toBeNull();
  });
});

describe('storage section', () => {
  it.each(['owner', 'admin'])('is there for the role %s', async (role) => {
    mount('/settings/account', me(role, {}));
    const link = await screen.findByRole('link', { name: 'Storage' });
    expect(link.getAttribute('href')).toBe('/settings/storage');
  });

  it('is not there for an editor', async () => {
    mount('/settings/account', me('editor', {}));
    expect(await screen.findByRole('link', { name: 'Saved texts' })).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Storage' })).toBeNull();
  });
});

describe('source code link', () => {
  it('links every member to the source the server names', async () => {
    mount('/settings/account', me('viewer', { sourceUrl: 'https://git.example.test/fork' }));
    const link = await screen.findByRole('link', { name: 'Source code' });
    expect(link.getAttribute('href')).toBe('https://git.example.test/fork');
    expect(link.getAttribute('target')).toBe('_blank');
  });
});
