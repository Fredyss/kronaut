// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';
import { hiddenKey } from '../../records/onboarding/hidden.ts';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const ONLY_CHANNEL = {
  channel: true,
  apiKey: false,
  agentDraft: false,
  agentApproved: false,
  agentPublished: false,
};

interface Answer {
  readonly status: number;
  readonly body: object;
}

function mount(role: string, answer: Answer = { status: 200, body: ONLY_CHANNEL }) {
  const counted = { requests: 0 };
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const path = new URL((input as Request).url).pathname;
      if (path === '/v1/me') {
        return Response.json({
          user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale: 'en' },
          workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
        });
      }
      if (path === '/v1/workspaces/ws_1/onboarding') {
        counted.requests += 1;
        return Response.json(answer.body, { status: answer.status });
      }
      return Response.json({ items: [], truncated: false });
    },
  });
  const { router, queryClient } = createApp(client, createMemoryHistory({ initialEntries: ['/'] }));
  render(<App router={router} queryClient={queryClient} client={client} />);
  return counted;
}

function region(): Promise<HTMLElement> {
  return screen.findByRole('region', { name: 'Get your agent posting' }, COLD);
}

async function toolbarShown(): Promise<void> {
  await screen.findByRole('link', { name: 'Today' }, COLD);
}

warmUp(async () => {
  mount('owner');
  await region();
});

function step(list: HTMLElement, label: string): HTMLElement {
  const item = within(list)
    .getAllByRole('listitem')
    .find((li) => li.textContent?.includes(label));
  if (item === undefined) throw new Error(`no step ${label}`);
  return item;
}

describe('first-run checklist', () => {
  for (const role of ['owner', 'admin']) {
    it(`shows the steps, the count and the current step to an ${role}`, async () => {
      mount(role);
      const list = await region();
      expect(within(list).getByText('1 of 5 done')).toBeTruthy();
      expect(
        within(list)
          .getAllByRole('listitem')
          .map((li) => li.textContent),
      ).toEqual([
        'DoneConnect a channel',
        'Create an API key',
        'Let your agent write a draft',
        "Approve your agent's post",
        'See it published',
      ]);
      expect(step(list, 'Create an API key').getAttribute('aria-current')).toBe('step');
      const href = (label: string) =>
        within(step(list, label)).queryByRole('link', { name: label })?.getAttribute('href');
      expect(href('Connect a channel')).toBe('/channels');
      expect(href('Create an API key')).toBe('/settings/api-keys');
      expect(href('Let your agent write a draft')).toBe('/settings/api-keys');
      expect(href("Approve your agent's post")).toBe('/inbox');
      expect(href('See it published')).toBeUndefined();
    });
  }

  for (const role of ['editor', 'contributor', 'viewer', 'client']) {
    it(`shows nothing to a ${role} and asks nothing`, async () => {
      const counted = mount(role);
      await toolbarShown();
      expect(screen.queryByRole('region', { name: 'Get your agent posting' })).toBeNull();
      expect(counted.requests).toBe(0);
    });
  }

  it('shows nothing when every step is done', async () => {
    const all = {
      ...ONLY_CHANNEL,
      apiKey: true,
      agentDraft: true,
      agentApproved: true,
      agentPublished: true,
    };
    const counted = mount('owner', { status: 200, body: all });
    await waitFor(() => expect(counted.requests).toBe(1));
    await toolbarShown();
    expect(screen.queryByRole('region', { name: 'Get your agent posting' })).toBeNull();
  });

  it('shows nothing when the request fails', async () => {
    const counted = mount('owner', {
      status: 403,
      body: { error: { code: 'forbidden', message: '' } },
    });
    await waitFor(() => expect(counted.requests).toBe(1));
    await toolbarShown();
    expect(screen.queryByRole('region', { name: 'Get your agent posting' })).toBeNull();
  });

  it('folds to the current step, opens again and remembers the choice', async () => {
    mount('owner');
    const steps = (list: HTMLElement) =>
      within(list)
        .getAllByRole('listitem')
        .map((li) => li.textContent);
    const toggle = (list: HTMLElement) => within(list).getByRole('button', { name: 'All steps' });
    const list = await region();
    expect(toggle(list).getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(toggle(list));
    expect(toggle(list).getAttribute('aria-expanded')).toBe('false');
    expect(steps(list)).toEqual(['Create an API key']);
    cleanup();
    mount('owner');
    const again = await region();
    expect(steps(again)).toEqual(['Create an API key']);
    fireEvent.click(toggle(again));
    expect(steps(again)).toHaveLength(5);
  });

  it('hides for good and remembers it in this browser', async () => {
    mount('owner');
    const list = await region();
    fireEvent.click(within(list).getByRole('button', { name: 'Hide' }));
    expect(screen.queryByRole('region', { name: 'Get your agent posting' })).toBeNull();
    expect(localStorage.getItem(hiddenKey('ws_1', 'usr_1'))).toBe('1');
  });

  it('sends no request when it was hidden before', async () => {
    localStorage.setItem(hiddenKey('ws_1', 'usr_1'), '1');
    const counted = mount('owner');
    await toolbarShown();
    expect(screen.queryByRole('region', { name: 'Get your agent posting' })).toBeNull();
    expect(counted.requests).toBe(0);
  });

  it('still hides when storage throws', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    // happy-dom's localStorage keeps the first method it sees, so spies need a fresh Storage.
    vi.stubGlobal('localStorage', new Storage());
    expect(() => localStorage.getItem('any')).toThrow('blocked');
    mount('owner');
    const list = await region();
    fireEvent.click(within(list).getByRole('button', { name: 'Hide' }));
    expect(screen.queryByRole('region', { name: 'Get your agent posting' })).toBeNull();
  });
});
