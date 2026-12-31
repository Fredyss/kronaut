// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { Toaster } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { DownloadButton } from './download-button.tsx';

const FILE = 'https://media.example.test/media/abc?exp=1&sig=x';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function show(answer: () => Response, original: 'stored' | 'cleared' | null = 'stored') {
  const followed: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    followed.push(this.href);
  });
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
  return { followed, calls, refreshed };
}

const button = () => screen.getByRole('button', { name: 'Download' });

describe('the download button', () => {
  it('asks for a link at each click and follows it', async () => {
    const { followed, calls } = show(() => Response.json({ url: FILE }));
    fireEvent.click(button());
    await waitFor(() => expect(followed).toEqual([FILE]));
    expect(calls).toEqual(['GET /v1/workspaces/ws_1/media/media_1/download']);
  });

  it('says that the file was deleted meanwhile, and reads the media again', async () => {
    const error = { code: 'media_cleared', message: '' };
    const { followed, refreshed } = show(() => Response.json({ error }, { status: 409 }));
    fireEvent.click(button());
    await screen.findByText('The file was deleted after publishing. Upload it again to use it.');
    expect(refreshed).toHaveBeenCalledWith({ queryKey: ['media', 'ws_1'] });
    expect(followed).toEqual([]);
  });

  it('says when the server has a problem, and changes nothing', async () => {
    const error = { code: 'unavailable', message: '' };
    const { followed, refreshed } = show(() => Response.json({ error }, { status: 503 }));
    fireEvent.click(button());
    await screen.findByRole('alert');
    expect(refreshed).not.toHaveBeenCalled();
    expect(followed).toEqual([]);
  });

  it.each(['cleared', null] as const)('is not there for a file that is %s', (original) => {
    show(() => Response.json({ url: FILE }), original);
    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull();
  });
});
