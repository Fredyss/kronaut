import type { MediaClearingUpdateData } from '@kronaut/sdk';
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { App, createApp } from '../../app.tsx';
import type { Clearing } from './clearing.ts';

const WS = '/v1/workspaces/ws_1';
export const CHANGE = `PATCH ${WS}/media-clearing`;
export const CONFIRM = `POST ${WS}/media-clearing/confirm`;
export const PASSWORD = 'POST /v1/auth/reauthenticate';

export const OFF: Clearing = {
  clearAfterDays: null,
  needsConfirmation: false,
  stored: { count: 12, bytes: 4_730_000_000 },
  clearable: { count: 8, bytes: 3_100_000_000 },
  nextClearsOn: null,
  publishingPaused: false,
  held: [],
};

export const ON: Clearing = {
  ...OFF,
  clearAfterDays: 14,
  nextClearsOn: '2030-01-14T10:00:00.000Z',
};

export function refusal(status: number, code: string, detail?: string): Response {
  const details = detail === undefined ? {} : { details: [{ path: '', code: detail }] };
  return Response.json({ error: { code, message: '', ...details } }, { status });
}

interface Server {
  clearing: Clearing;
  confirmed: boolean;
  refuse: (() => Response) | null;
  unread: boolean;
  // The next change is made, but its answer gets lost.
  lose: boolean;
  // Holds every answer back until it is over.
  wait: Promise<unknown> | null;
  readonly calls: string[];
  readonly bodies: unknown[];
}

type Change = MediaClearingUpdateData['body'];

// Without a change it is the confirmation after a restore.
function changed(server: Server, change?: Change): Response {
  const now = server.clearing.clearAfterDays;
  const { clearAfterDays, expectedDays = now } = change ?? { clearAfterDays: now };
  const turnsOff = change?.clearAfterDays === null;
  if (!server.confirmed && !turnsOff) return refusal(403, 'forbidden', 'reauth_required');
  if (expectedDays !== now && clearAfterDays !== now) return refusal(409, 'version_conflict');
  const needsConfirmation = server.clearing.needsConfirmation && change !== undefined && !turnsOff;
  server.clearing = { ...server.clearing, clearAfterDays, needsConfirmation };
  const { publishingPaused } = server.clearing;
  return Response.json({ clearAfterDays, needsConfirmation, publishingPaused });
}

function answer(server: Server, call: string, body: unknown): Response {
  if (call === `GET ${WS}/media-clearing`) {
    return server.unread ? refusal(403, 'forbidden') : Response.json(server.clearing);
  }
  if (call === PASSWORD) {
    if (server.refuse !== null) return server.refuse();
    server.confirmed = true;
    return Response.json({ reauthenticatedAt: '2026-12-24T10:00:00.000Z' });
  }
  if (call !== CHANGE && call !== CONFIRM) return refusal(404, 'not_found');
  if (server.refuse !== null) return server.refuse();
  return changed(server, call === CHANGE ? (body as Change) : undefined);
}

export function show(clearing: Clearing, role = 'owner', locale = 'en') {
  const server: Server = {
    clearing,
    confirmed: true,
    refuse: null,
    unread: false,
    lose: false,
    wait: null,
    calls: [],
    bodies: [],
  };
  // Like the real server: a request with a known key gets the old answer, and changes nothing.
  const answers = new Map<string, Response>();
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (raw) => {
      const request = raw as Request;
      const call = `${request.method} ${new URL(request.url).pathname}`;
      if (call === 'GET /v1/me') {
        return Response.json({
          user: { id: 'usr_1', displayName: 'Ada', email: 'ada@example.test', locale },
          workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
          closedWorkspaces: [],
        });
      }
      const text = await request.text();
      const body: unknown = text === '' ? null : JSON.parse(text);
      server.calls.push(call);
      if (call === CHANGE) server.bodies.push(body);
      await server.wait;
      const key = request.headers.get('idempotency-key');
      if (key === null) return answer(server, call, body);
      const reply = answers.get(key) ?? answer(server, call, body);
      answers.set(key, reply);
      if (!server.lose) return reply.clone();
      server.lose = false;
      throw new TypeError('Failed to fetch');
    },
  });
  const history = createMemoryHistory({ initialEntries: ['/settings/storage'] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  const writes = () => server.calls.filter((call) => !call.startsWith('GET '));
  return { server, queryClient, writes };
}

// After "Not now" the switch ignores what still belongs to that press.
export const afterTheSamePress = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 500)));

export const card = (name: string) => screen.findByRole('region', { name });
export const dialog = () => screen.findByRole('dialog', { name: /^Delete video files/ });
const field = () => screen.findByRole('spinbutton', { name: 'Days to wait' });

export async function flip(): Promise<void> {
  const control = await screen.findByRole('switch');
  await waitFor(
    () => {
      if (control.getAttribute('aria-disabled') === 'true') throw new Error('disabled');
    },
    { timeout: 3000 },
  );
  control.focus();
  fireEvent.click(control);
}

export async function typeDays(typed: string): Promise<HTMLElement> {
  const days = await field();
  fireEvent.change(days, { target: { value: typed } });
  return days;
}

export async function press(name: string): Promise<void> {
  const button = await screen.findByRole('button', { name });
  button.focus();
  fireEvent.click(button);
}

// A browser clicks a button for each Enter that nobody has prevented, also for the ones of a key held down.
export function pressEnter(button: HTMLElement, { repeat = false } = {}): void {
  if (fireEvent.keyDown(button, { key: 'Enter', repeat })) fireEvent.click(button);
}

export async function givePassword(): Promise<void> {
  const password = await screen.findByLabelText('Password', { selector: 'input' });
  fireEvent.change(password, { target: { value: 'correct horse' } });
  await press('Confirm');
}

export async function rows(name: string): Promise<string[]> {
  const region = within(await card(name));
  return region.getAllByText(/./, { selector: 'span' }).map((one) => one.textContent ?? '');
}
