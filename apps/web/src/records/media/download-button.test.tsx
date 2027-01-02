// @vitest-environment happy-dom
// @vitest-environment-options {"settings":{"disableIframePageLoading":true}}
import { createApiClient } from '@kronaut/sdk';
import { Toaster } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { clearToasts } from '../../composer/compose/testing.tsx';
import { DownloadButton } from './download-button.tsx';

const FILE = 'https://media.example.test/media/abc?exp=1&sig=x';

const REFRESH = [[{ queryKey: ['media', 'ws_1'] }], [{ queryKey: ['posts', 'ws_1'] }]];

const frames = () => [...document.querySelectorAll('iframe')].map(({ src }) => src);

beforeEach(() => vi.stubGlobal('fetch', async () => new Response()));

afterEach(() => {
  cleanup();
  clearToasts();
  vi.useRealTimers();
  for (const frame of document.querySelectorAll('iframe')) frame.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type Original = 'stored' | 'cleared' | 'damaged' | null;

function show(answer: () => Response, original: Original = 'stored') {
  const calls: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const { method, url } = input as Request;
      calls.push(`${method} ${new URL(url).pathname}`);
      return answer();
    },
  });
  const queryClient = new QueryClient();
  const refreshed = vi.spyOn(queryClient, 'invalidateQueries');
  render(
    <QueryClientProvider client={queryClient}>
      <ApiClientContext value={client}>
        <DownloadButton workspaceId="ws_1" asset={{ id: 'media_1', original }} />
        <Toaster dismissLabel="Dismiss" />
      </ApiClientContext>
    </QueryClientProvider>,
  );
  return { calls, refreshed };
}

const button = () => screen.getByRole('button', { name: 'Download' });

describe('the download button', () => {
  it('asks for a link at each click and saves its file beside the app', async () => {
    const { calls } = show(() => Response.json({ url: FILE }));
    fireEvent.click(button());
    await waitFor(() => expect(frames()).toEqual([FILE]));
    expect(calls).toEqual(['GET /v1/workspaces/ws_1/media/media_1/download']);
    await waitFor(() => expect(button()).toHaveProperty('disabled', false));
    fireEvent.click(button());
    await waitFor(() => expect(frames()).toEqual([FILE, FILE]));
    expect(calls).toHaveLength(2);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('reads the media and the posts again when a file that counted as damaged can be downloaded', async () => {
    const { refreshed } = show(() => Response.json({ url: FILE }), 'damaged');
    fireEvent.click(button());
    await waitFor(() => expect(frames()).toEqual([FILE]));
    expect(refreshed.mock.calls).toEqual(REFRESH);
  });

  it('says that a file is still damaged', async () => {
    const error = { code: 'media_damaged', message: '' };
    const { refreshed } = show(() => Response.json({ error }, { status: 409 }), 'damaged');
    fireEvent.click(button());
    await screen.findByText('The stored file is damaged or missing. Upload it again to use it.');
    expect(refreshed.mock.calls).toEqual(REFRESH);
    expect(frames()).toEqual([]);
  });

  it('says when the file could not be downloaded, and changes nothing', async () => {
    const { refreshed } = show(() => Response.json({ url: FILE }));
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
    fireEvent.click(button());
    await screen.findByText("The file couldn't be downloaded. Try again.");
    expect(refreshed).not.toHaveBeenCalled();
    expect(frames()).toEqual([]);
    expect(button()).toHaveProperty('disabled', false);
  });

  it('says when the media address is slow, and can be pressed again', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    show(() => Response.json({ url: FILE }));
    vi.stubGlobal('fetch', () => new Promise(() => undefined));
    fireEvent.click(button());
    await waitFor(() => expect(button()).toHaveProperty('disabled', true));
    await vi.advanceTimersByTimeAsync(10_000);
    await screen.findByText('This is taking longer than usual. The download will start by itself.');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(frames()).toEqual([FILE]);
    await waitFor(() => expect(button()).toHaveProperty('disabled', false));
  });

  it('says that the file was deleted meanwhile, and reads the media and the posts again', async () => {
    const error = { code: 'media_cleared', message: '' };
    const { refreshed } = show(() => Response.json({ error }, { status: 409 }));
    fireEvent.click(button());
    await screen.findByText('The file was deleted after publishing. Upload it again to use it.');
    expect(refreshed.mock.calls).toEqual(REFRESH);
    expect(frames()).toEqual([]);
  });

  it('says when the server has a problem, and changes nothing', async () => {
    const error = { code: 'unavailable', message: '' };
    const { refreshed } = show(() => Response.json({ error }, { status: 503 }));
    fireEvent.click(button());
    await screen.findByText("Kronaut can't be reached right now. Try again in a moment.");
    expect(refreshed).not.toHaveBeenCalled();
    expect(frames()).toEqual([]);
  });

  it.each(['cleared', null] as const)('is not there for a file that is %s', (original) => {
    show(() => Response.json({ url: FILE }), original);
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull();
  });
});
