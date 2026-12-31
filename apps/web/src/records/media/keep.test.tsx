// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { Toaster } from '@kronaut/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientContext } from '../../base/api/client.ts';
import { LocaleContext } from '../../base/locale/context.ts';
import { clearToasts } from '../../composer/compose/testing.tsx';
import { KeepButton, KeepNote } from './keep.tsx';

afterEach(() => {
  cleanup();
  clearToasts();
  vi.useRealTimers();
});

const DAY = '2030-01-14T10:00:00.000Z';
const WAITING = { id: 'media_1', kept: false, clearsOn: DAY };
const KEPT = { id: 'media_1', kept: true, clearsOn: null };

function show(asset: typeof WAITING | typeof KEPT, answer = () => Response.json({})) {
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
  const view = render(
    <QueryClientProvider client={queryClient}>
      <ApiClientContext value={client}>
        <LocaleContext value={{ locale: 'en', choose: () => undefined }}>
          <KeepNote id="note" asset={asset} />
          <KeepButton workspaceId="ws_1" asset={asset} describedBy="note" />
          <Toaster dismissLabel="Dismiss" />
        </LocaleContext>
      </ApiClientContext>
    </QueryClientProvider>,
  );
  return { calls, refreshed, queryClient, view };
}

const button = (name: string) => screen.getByRole('button', { name });
const MEDIA = expect.objectContaining({ queryKey: ['media', 'ws_1'] });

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

  it('drops a read that began before the change', async () => {
    const { queryClient } = show(WAITING);
    const canceled = vi.spyOn(queryClient, 'cancelQueries');
    fireEvent.click(button('Keep'));
    await waitFor(() => expect(canceled).toHaveBeenCalledWith(MEDIA));
  });

  it('says so and reads the media again when the file is gone meanwhile', async () => {
    const gone = { error: { code: 'media_cleared', message: '' } };
    const { refreshed } = show(WAITING, () => Response.json(gone, { status: 409 }));
    fireEvent.click(button('Keep'));
    expect(await screen.findByRole('alert')).toBeDefined();
    expect(refreshed).toHaveBeenCalledWith(MEDIA);
    await waitFor(() => expect(button('Keep')).toHaveProperty('disabled', false));
  });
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
});

it('says and offers nothing for any other file', () => {
  const { view } = show({ id: 'media_1', kept: false, clearsOn: null } as never);
  expect(view.container.querySelector('#note')).toBeNull();
  expect(screen.queryByRole('button', { name: /keep/i })).toBeNull();
});
