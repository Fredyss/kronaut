// @vitest-environment happy-dom
import * as cs from '@kronaut/i18n/settings/messages/cs';
import * as en from '@kronaut/i18n/settings/messages/en';
import * as sk from '@kronaut/i18n/settings/messages/sk';
import { createApiClient } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import { COMPANY_RETENTION } from './kinds.ts';
import type { AssistantStatus } from './queries.ts';
import { AssistantSettingsPage } from './settings-page.tsx';
import { SHOWN_LIST } from './shown-list.ts';

vi.mock('@kronaut/ui', async (original) => ({
  ...(await original<typeof import('@kronaut/ui')>()),
  toast: vi.fn(),
}));

afterEach(cleanup);

const OFF: AssistantStatus = {
  ...SHOWN_LIST,
  configured: true,
  on: false,
  mayAsk: true,
  kinds: ['brief', 'rewrite_text', 'brand', 'channels', 'free_times', 'recent_posts', 'images'],
  enabledAt: null,
};
const ON: AssistantStatus = { ...OFF, on: true, enabledAt: '2026-12-23T10:00:00.000Z' };

const withdrawn = (from: AssistantStatus) => ({ ...from, on: false, enabledAt: null });

type Answer = (next: AssistantStatus) => Response | Promise<Response>;

function open(status: AssistantStatus, role = 'owner', answer: Answer = Response.json) {
  const bodies: unknown[] = [];
  let current = status;
  const fetch = async (raw: Request | URL | string) => {
    const request = raw as Request;
    if (new URL(request.url).pathname === '/v1/me') {
      return Response.json({
        user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
        workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
      });
    }
    if (request.method === 'PUT') {
      const body = (await request.json()) as { on: boolean };
      bodies.push(body);
      current = body.on ? { ...current, on: true, enabledAt: ON.enabledAt } : withdrawn(current);
      return await answer(current);
    }
    return Response.json(current);
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApiClientContext.Provider value={createApiClient({ baseUrl: 'http://kronaut.test', fetch })}>
        <LocaleContext.Provider value={{ locale: 'en', choose: () => undefined }}>
          <AssistantSettingsPage />
        </LocaleContext.Provider>
      </ApiClientContext.Provider>
    </QueryClientProvider>,
  );
  return bodies;
}

const turnOn = () => screen.queryByRole('button', { name: en.settings_assistant_turn_on({}) });
const turnOff = () => screen.queryByRole('button', { name: en.settings_assistant_turn_off({}) });

describe('the assistant settings page', () => {
  it('names the company and every kind of data before it offers the switch', async () => {
    open(OFF);
    expect(await screen.findByText(/Anthropic/)).toBeDefined();
    const items = screen.getAllByRole('listitem').map((item) => item.textContent);
    for (const text of [
      en.settings_assistant_kind_brief({}),
      en.settings_assistant_kind_rewrite({}),
      en.settings_assistant_kind_brand({}),
      en.settings_assistant_kind_channels({}),
      en.settings_assistant_kind_times({}),
      en.settings_assistant_kind_posts({}),
      en.settings_assistant_kind_images({}),
      en.settings_assistant_know_names({}),
      en.settings_assistant_know_retention({}),
      en.settings_assistant_know_cost({}),
      en.settings_assistant_know_approval({}),
    ]) {
      expect(items.some((item) => item?.startsWith(text))).toBe(true);
    }
    const retention = screen.getByRole('link', {
      name: en.settings_assistant_know_retention_link({}),
    });
    expect(retention.getAttribute('href')).toBe(COMPANY_RETENTION);
    expect(turnOn()).not.toBeNull();
  });

  it('opts in to exactly the list it shows, and turns off again', async () => {
    const bodies = open(OFF);
    fireEvent.click(await screen.findByRole('button', { name: en.settings_assistant_turn_on({}) }));
    fireEvent.click(
      await screen.findByRole('button', { name: en.settings_assistant_turn_off({}) }),
    );
    await vi.waitFor(() => expect(bodies).toEqual([{ on: true, ...SHOWN_LIST }, { on: false }]));
  });

  it.each([
    ['a newer list with the same kinds', { dataVersion: SHOWN_LIST.dataVersion + 1 }],
    ['another company', { company: 'someone_else' }],
    ['a kind without a label', { kinds: [...OFF.kinds, 'comments'] }],
  ])('offers no opt-in and asks for a reload for %s', async (_what, change) => {
    open({ ...OFF, ...change } as AssistantStatus);
    await screen.findByRole('button', { name: en.settings_assistant_reload({}) });
    expect(turnOn()).toBeNull();
    expect(screen.queryByText(en.settings_assistant_sent_title({}))).toBeNull();
  });

  it('asks to confirm again after the list changed', async () => {
    open({ ...ON, on: false });
    expect((await screen.findByRole('status')).textContent).toContain('has changed since');
    expect(turnOn()).not.toBeNull();
  });

  it.each([
    ['an owner whose page is out of date', { dataVersion: SHOWN_LIST.dataVersion + 1 }, 'owner'],
    ['an editor, who may not confirm', {}, 'editor'],
  ])('only says it is off after the list changed to %s', async (_who, change, role) => {
    open({ ...ON, on: false, ...change }, role);
    expect((await screen.findByRole('status')).textContent).toBe(en.settings_assistant_off({}));
    expect(turnOn()).toBeNull();
  });

  it('says that the operator has to set it up, and still lets an old opt-in be taken back', async () => {
    open({ ...ON, configured: false, on: false });
    expect((await screen.findByRole('status')).textContent).toBe(
      en.settings_assistant_not_configured({}),
    );
    expect(turnOn()).toBeNull();
    expect(turnOff()).not.toBeNull();
  });

  it('moves the focus to the status when taking an opt-in back leaves no switch', async () => {
    open({ ...ON, configured: false, on: false });
    const button = await screen.findByRole('button', { name: en.settings_assistant_turn_off({}) });
    button.focus();
    fireEvent.click(button);
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('status')));
    expect(turnOff()).toBeNull();
  });

  it('sends one request for a second press while it saves', async () => {
    const held = Promise.withResolvers<void>();
    const bodies = open(OFF, 'owner', async (next) => {
      await held.promise;
      return Response.json(next);
    });
    const button = await screen.findByRole('button', { name: en.settings_assistant_turn_on({}) });
    fireEvent.click(button);
    await vi.waitFor(() => expect(button.getAttribute('aria-disabled')).toBe('true'));
    fireEvent.click(button);
    held.resolve();
    await screen.findByRole('button', { name: en.settings_assistant_turn_off({}) });
    expect(bodies).toHaveLength(1);
  });

  it('says that the page is out of date when the server refuses its list', async () => {
    open(OFF, 'owner', () =>
      Response.json(
        { type: 'about:blank', title: 'Conflict', status: 409, code: 'conflict' },
        { status: 409, headers: { 'content-type': 'application/problem+json' } },
      ),
    );
    fireEvent.click(await screen.findByRole('button', { name: en.settings_assistant_turn_on({}) }));
    await vi.waitFor(() =>
      expect(toast).toHaveBeenCalledWith(en.settings_assistant_outdated({}), 'destructive'),
    );
  });

  it('shows an editor the list and no switch', async () => {
    open(OFF, 'editor');
    await screen.findByText(en.settings_read_only({}));
    expect(screen.getByText(en.settings_assistant_kind_brief({}))).toBeDefined();
    expect(turnOn()).toBeNull();
  });

  it('has words of its own for every kind in all three languages', () => {
    const texts = (messages: typeof en) =>
      Object.entries(messages)
        .filter(([key]) => key.startsWith('settings_assistant_kind_'))
        .map(([, message]) => (message as (inputs: object) => string)({}));
    const all = [texts(en), texts(sk as typeof en), texts(cs as typeof en)];
    for (const language of all) expect(new Set(language).size).toBe(OFF.kinds.length * 2);
    expect(all[1]).not.toEqual(all[0]);
    expect(all[2]).not.toEqual(all[0]);
  });
});
