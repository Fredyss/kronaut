// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { Toaster } from '@kronaut/ui';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import { clearToasts } from '../../composer/compose/testing.tsx';
import { KeepButton, KeepNote } from './keep.tsx';

afterEach(() => {
  cleanup();
  clearToasts();
  vi.useRealTimers();
  onlineManager.setOnline(true);
});

const DAY = '2030-01-14T10:00:00.000Z';
type Asset = Parameters<typeof KeepButton>[0]['asset'];

const WAITING: Asset = {
  id: 'media_1',
  original: 'stored',
  kept: false,
  clearsOn: DAY,
  clearingPaused: false,
};
const KEPT: Asset = { ...WAITING, kept: true, clearsOn: null };
const NEITHER: Asset = { ...WAITING, clearsOn: null };
const CLEARED: Asset = { ...NEITHER, original: 'cleared' };

type Answer = (request: Request) => Response | Promise<Response>;

function show(first: Asset, answer: Answer = () => Response.json({})) {
  const calls: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      calls.push(`${request.method} ${new URL(request.url).pathname}`);
      return answer(request);
    },
  });
  const queryClient = new QueryClient();
  const refreshed = vi.spyOn(queryClient, 'invalidateQueries');
  const page = (asset: Asset) => (
    <QueryClientProvider client={queryClient}>
      <ApiClientContext value={client}>
        <LocaleContext value={{ locale: 'en', choose: () => undefined }}>
          <div tabIndex={-1} data-testid="around">
            <KeepNote id="note" asset={asset} />
            <KeepButton workspaceId="ws_1" asset={asset} describedBy="note" />
          </div>
          <Toaster dismissLabel="Dismiss" />
        </LocaleContext>
      </ApiClientContext>
    </QueryClientProvider>
  );
  const view = render(page(first));
  return { calls, refreshed, queryClient, view, turn: (next: Asset) => view.rerender(page(next)) };
}

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 30)));
const button = (name: string) => screen.getByRole('button', { name });
const pressWhenReady = async (name: string) => {
  await waitFor(() => expect(button(name).getAttribute('aria-disabled')).toBe('false'), {
    timeout: 3000,
  });
  fireEvent.click(button(name));
};
const MEDIA = expect.objectContaining({ queryKey: ['media', 'ws_1'] });
const POSTS = expect.objectContaining({ queryKey: ['posts', 'ws_1'] });

describe('a video that is going to be deleted', () => {
  it('says on which day, and is kept with one click', async () => {
    const { calls, refreshed } = show(WAITING);
    expect(screen.getByText('The video file will be deleted on Jan 14, 2030.')).toBeDefined();
    expect(button('Keep').getAttribute('aria-describedby')).toBe('note');
    fireEvent.click(button('Keep'));
    await waitFor(() => expect(refreshed).toHaveBeenCalledWith(MEDIA));
    expect(calls).toEqual(['POST /v1/workspaces/ws_1/media/media_1/keep']);
  });

  it('names no day that is over', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2030-02-03T12:00:00.000Z') });
    show(WAITING);
    expect(screen.getByText('The video file will be deleted on Feb 3, 2030.')).toBeDefined();
  });

  it('names no day while publishing is paused on the server, and can be kept all the same', () => {
    const { turn } = show({ ...WAITING, clearingPaused: true });
    const text =
      'The video file will be deleted, but not while publishing is paused on this server.';
    expect(screen.getByRole('status').textContent).toBe(text);
    expect(button('Keep')).toBeDefined();
    turn({ ...KEPT, clearingPaused: true });
    expect(screen.getByRole('status').textContent).toMatch(/^This video file is kept/);
  });

  it('is kept when "Keep" is pressed again, also when the answer to the first time was lost', async () => {
    const server = { kept: false, lose: true, answers: new Map<string | null, unknown>() };
    const { calls, turn } = show(WAITING, async ({ method, headers }) => {
      const key = headers.get('idempotency-key');
      if (!server.answers.has(key)) {
        server.kept = method === 'POST';
        server.answers.set(key, { ...WAITING, kept: server.kept, clearsOn: null });
      }
      if (!server.lose) return Response.json(server.answers.get(key));
      server.lose = false;
      throw new TypeError('Failed to fetch');
    });
    await pressWhenReady('Keep');
    await screen.findByRole('alert');
    turn(KEPT);
    await pressWhenReady("Don't keep");
    await screen.findByText("The video file isn't kept any more");
    expect(server.kept).toBe(false);
    turn(NEITHER);
    await pressWhenReady('Keep');
    await waitFor(() => expect(calls).toHaveLength(3));
    expect(server.kept).toBe(true);
  }, 10_000);

  it('drops a read that began before the change', async () => {
    const { queryClient } = show(WAITING);
    const canceled = vi.spyOn(queryClient, 'cancelQueries');
    fireEvent.click(button('Keep'));
    await waitFor(() => expect(canceled).toHaveBeenCalledWith(MEDIA));
  });

  it('says that the file is gone meanwhile, reads the media and the posts again, and keeps the focus near', async () => {
    const gone = { error: { code: 'media_cleared', message: '' } };
    const { refreshed, turn } = show(WAITING, () => Response.json(gone, { status: 409 }));
    button('Keep').focus();
    fireEvent.click(button('Keep'));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Video deleted after publishing',
    );
    expect(refreshed).toHaveBeenCalledWith(MEDIA);
    expect(refreshed).toHaveBeenCalledWith(POSTS);
    turn(CLEARED);
    expect(screen.queryByRole('button', { name: /keep/i })).toBeNull();
    expect(document.activeElement).toBe(screen.getByTestId('around'));
  });

  it('is asked once, and the button keeps the focus and turns into the way back', async () => {
    const { calls, turn } = show(WAITING, () => new Promise(() => undefined));
    const pressed = button('Keep');
    pressed.focus();
    fireEvent.click(pressed);
    await waitFor(() => expect(pressed.getAttribute('aria-disabled')).toBe('true'));
    fireEvent.click(pressed);
    await settle();
    expect(calls).toHaveLength(1);
    turn(KEPT);
    expect(document.activeElement).toBe(button("Don't keep"));
    expect(screen.getByRole('status').textContent).toMatch(/^This video file is kept/);
  });
});

it('ignores Enter that is held down, and takes every single press of it', () => {
  show(WAITING);
  const enter = (repeat: boolean) => fireEvent.keyDown(button('Keep'), { key: 'Enter', repeat });
  expect(enter(true)).toBe(false);
  expect(enter(false)).toBe(true);
});

describe('a kept video', () => {
  it('says so, and is given back with one click', async () => {
    const { calls, refreshed } = show(KEPT);
    expect(screen.getByText(/^This video file is kept/)).toBeDefined();
    fireEvent.click(button("Don't keep"));
    await screen.findByText("The video file isn't kept any more");
    expect(calls).toEqual(['DELETE /v1/workspaces/ws_1/media/media_1/keep']);
    expect(refreshed).toHaveBeenCalledWith(MEDIA);
  });

  it('can be kept again a second later, before the server knows the day', async () => {
    const { calls, turn } = show(KEPT);
    const pressed = button("Don't keep");
    pressed.focus();
    fireEvent.click(pressed);
    await screen.findByText("The video file isn't kept any more");
    turn(NEITHER);
    expect(document.activeElement).toBe(button('Keep'));
    await pressWhenReady('Keep');
    await waitFor(() => expect(calls).toHaveLength(2));
    expect(calls[1]).toBe('POST /v1/workspaces/ws_1/media/media_1/keep');
  });
});

it.each([
  ['Keep', WAITING, { kept: true, clearsOn: null }],
  ["Don't keep", KEPT, { kept: false, clearsOn: null }],
])('shows the answer to "%s" at once, also when the next read fails', async (name, asset, now) => {
  const { queryClient, refreshed } = show(asset, () => Response.json({ ...asset, ...now }));
  const key = ['media', 'ws_1', 'previews', 'media_1'];
  queryClient.setQueryData(key, [asset]);
  fireEvent.click(button(name));
  await waitFor(() => expect(refreshed).toHaveBeenCalledWith(MEDIA));
  expect(queryClient.getQueryData(key)).toEqual([{ ...asset, ...now }]);
});

it.each([
  ['Keep', WAITING],
  ["Don't keep", KEPT],
])('fails at once without a connection, and doesn’t go out later: %s', async (name, asset) => {
  const cut = { on: true };
  const { calls } = show(asset, () => {
    if (cut.on) throw new TypeError('Failed to fetch');
    return Response.json({});
  });
  onlineManager.setOnline(false);
  fireEvent.click(button(name));
  expect(await screen.findByRole('alert')).toBeDefined();
  await waitFor(() => expect(button(name).getAttribute('aria-disabled')).toBe('false'));
  cut.on = false;
  onlineManager.setOnline(true);
  await settle();
  expect(calls).toHaveLength(1);
});

it('says and offers nothing for any other file', () => {
  const { view } = show(NEITHER);
  expect(view.container.querySelector('#note')).toBeNull();
  expect(screen.queryByRole('button', { name: /keep/i })).toBeNull();
});
