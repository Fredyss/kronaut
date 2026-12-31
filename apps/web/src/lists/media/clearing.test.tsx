// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../app.tsx';
import { COLD, clearToasts, MEDIA_ASSET, warmUp } from '../../composer/compose/testing.tsx';

afterEach(() => {
  cleanup();
  clearToasts();
});

const MEDIA = '/v1/workspaces/ws_1/media';
const ID = `media_${'0'.repeat(26)}`;
const VIDEO = {
  ...MEDIA_ASSET,
  id: ID,
  kind: 'video',
  mime: 'video/mp4',
  altText: 'A skater goes home',
  durationMs: 6000,
  frameRate: 30,
  createdAt: '2026-10-20T08:00:00.000Z',
  previewUrl: null,
  playUrl: null,
  rejectedReason: null,
  duplicateOf: null,
  clearsOn: '2030-01-14T10:00:00.000Z' as string | null,
};
const DATE = 'The video file will be deleted on Jan 14, 2030.';

interface Mount {
  readonly role?: string;
  readonly path?: string;
  readonly listed?: boolean;
  readonly found?: boolean;
  readonly video?: Partial<typeof VIDEO>;
}

function mount(given: Mount = {}) {
  const { role = 'contributor', path = '/media', listed = true, found = true } = given;
  const server = { video: { ...VIDEO, ...given.video } };
  const calls: string[] = [];
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const { method, url } = input as Request;
      const call = `${method} ${new URL(url).pathname}`;
      calls.push(call);
      if (call === 'GET /v1/me') {
        return Response.json({
          user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
          workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
        });
      }
      if (call === `GET ${MEDIA}`) {
        const item = { ...server.video, usageCount: 1, brandImage: false };
        return Response.json({ items: listed ? [item] : [], nextCursor: null });
      }
      if (call === `GET ${MEDIA}/${ID}` && found) return Response.json(server.video);
      if (call === `GET ${MEDIA}/${ID}/usage`) return Response.json({ items: [] });
      if (call === `POST ${MEDIA}/${ID}/keep`) {
        server.video = { ...server.video, kept: true, clearsOn: null };
        return Response.json(server.video);
      }
      return Response.json({ error: { code: 'not_found', message: '' } }, { status: 404 });
    },
  });
  const history = createMemoryHistory({ initialEntries: [path] });
  const { router, queryClient } = createApp(client, history);
  render(<App router={router} queryClient={queryClient} client={client} />);
  return { history, calls };
}

const TILE = { name: 'Video uploaded Oct 20, 2026' };
const panel = () => screen.findByRole('dialog');

warmUp(async () => {
  mount();
  await screen.findByRole('button', TILE, COLD);
});

describe('a video the library is going to lose', () => {
  it('gives the focus back to its tile when the panel closes', async () => {
    mount();
    const tile = await screen.findByRole('button', TILE);
    tile.focus();
    fireEvent.click(tile);
    fireEvent.click(within(await panel()).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(document.activeElement).toBe(tile));
  });

  it('names the day, offers "Keep" beside the download, and shows what the server says then', async () => {
    mount();
    fireEvent.click(await screen.findByRole('button', TILE));
    const opened = within(await panel());
    expect(opened.getByText(DATE)).toBeDefined();
    expect(opened.getByRole('button', { name: 'Download' })).toBeDefined();
    fireEvent.click(opened.getByRole('button', { name: 'Keep' }));
    await opened.findByText(/^This video file is kept/);
    expect(opened.getByRole('button', { name: "Don't keep" })).toBeDefined();
    expect(opened.queryByText(DATE)).toBeNull();
  });

  it('names only the day to a viewer', async () => {
    mount({ role: 'viewer' });
    fireEvent.click(await screen.findByRole('button', TILE));
    const opened = within(await panel());
    expect(opened.getByText(DATE)).toBeDefined();
    expect(opened.queryByRole('button', { name: 'Keep' })).toBeNull();
  });
});

describe('a second press on "Keep"', () => {
  it('doesn’t take the first one back', async () => {
    const { calls } = mount();
    fireEvent.click(await screen.findByRole('button', TILE));
    const opened = within(await panel());
    fireEvent.click(opened.getByRole('button', { name: 'Keep' }));
    const turned = await opened.findByRole('button', { name: "Don't keep" });
    fireEvent.click(turned);
    await waitFor(() => expect(turned.getAttribute('aria-disabled')).toBe('false'), {
      timeout: 3000,
    });
    expect(opened.getByText(/^This video file is kept/)).toBeDefined();
    expect(calls.filter((call) => !call.startsWith('GET'))).toEqual([`POST ${MEDIA}/${ID}/keep`]);
  });
});

describe('a video without a day, as while deleting is off or paused after a restore', () => {
  const HINT = /^Choose “Keep” if this video file must never be deleted/;

  it('can be kept beforehand, and the panel says what that does', async () => {
    mount({ video: { clearsOn: null } });
    fireEvent.click(await screen.findByRole('button', TILE));
    const opened = within(await panel());
    const keep = opened.getByRole('button', { name: 'Keep' });
    expect(keep.getAttribute('aria-describedby')).toBe(opened.getByText(HINT).id);
    fireEvent.click(keep);
    await opened.findByText(/^This video file is kept/);
    expect(opened.queryByText(HINT)).toBeNull();
  });

  it.each([
    ['a viewer', { role: 'viewer', video: { clearsOn: null } }],
    ['a damaged file', { video: { clearsOn: null, original: 'damaged' } }],
    ['a video that is still converted', { video: { clearsOn: null, original: null } }],
  ])('offers nothing for %s', async (_what, given) => {
    mount(given as Mount);
    fireEvent.click(await screen.findByRole('button', { name: /^Video uploaded Oct 20/ }));
    const opened = within(await panel());
    expect(opened.queryByText(HINT)).toBeNull();
    expect(opened.queryByRole('button', { name: 'Keep' })).toBeNull();
  });
});

describe('a link to one video', () => {
  it('opens it once, also when the list doesn’t hold it', async () => {
    const { history } = mount({ path: `/media?video=${ID}`, listed: false });
    const opened = within(await panel());
    expect(await opened.findByText(DATE)).toBeDefined();
    await waitFor(() => expect(history.location.href).toBe('/media'));
    fireEvent.click(opened.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const heading = screen.getByRole('heading', { name: 'Media library' });
    expect(document.activeElement).toBe(heading.closest('section'));
  });

  it('says so when the video is gone, and takes it out of the address, because no reload helps', async () => {
    const { history } = mount({ path: `/media?video=${ID}`, found: false });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain("This video isn't in the media library any more");
    await waitFor(() => expect(history.location.href).toBe('/media'));
    fireEvent.click(within(alert).getByRole('button'));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('asks for nothing when the address names no video', async () => {
    const { calls } = mount({ path: '/media?video=nonsense' });
    await screen.findByRole('button', TILE);
    expect(calls.filter((call) => call.includes('nonsense'))).toEqual([]);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
