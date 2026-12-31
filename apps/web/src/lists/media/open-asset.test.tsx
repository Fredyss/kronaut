// @vitest-environment happy-dom
import { focusManager } from '@tanstack/react-query';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { COLD, clearToasts, warmUp } from '../../composer/compose/testing.tsx';
import { mountMedia, open, PHOTO, type } from './brand-image/testing.tsx';

const NEWER = { ...PHOTO, id: 'media_newer', createdAt: '2026-10-22T08:00:00.000Z' };
const TILE = { name: 'Image uploaded Oct 20, 2026' };
const NEWER_TILE = { name: 'Image uploaded Oct 22, 2026' };

afterEach(() => {
  cleanup();
  clearToasts();
  focusManager.setFocused(undefined);
});

warmUp(async () => {
  mountMedia();
  await screen.findAllByRole('button', TILE, COLD);
});

function refused(status: number, code: string): Response {
  return Response.json({ error: { code, message: '' } }, { status });
}

function post(at: number) {
  return {
    postId: `post_${at}`,
    title: 'Launch day',
    excerpt: 'Hello',
    publishSummary: 'draft',
    scheduledAt: null,
    links: [],
  };
}

// What a read of one asset answers has no usage and no brand image mark.
function alone(changes: object) {
  const { usageCount: _, brandImage: __, ...asset } = { ...PHOTO, ...changes };
  return Response.json({ ...asset, playUrl: null });
}

async function typeInPanel() {
  const server = {
    items: [PHOTO],
    own: (): Response | Promise<Response> => alone({}),
    onSave: () => {},
    posts: 0,
    ownReads: 0,
    listReads: 0,
  };
  mountMedia({
    gets: {
      '/media': () => {
        server.listReads += 1;
        const page = Response.json({ items: server.items, nextCursor: null });
        return new Promise((resolve) => setTimeout(() => resolve(page), 5));
      },
      '/media/media_photo/usage': () =>
        Response.json({ items: Array.from({ length: server.posts }, (_, at) => post(at)) }),
      '/media/media_photo': () => {
        server.ownReads += 1;
        return server.own();
      },
      '/media/': () => {
        server.ownReads += 1;
        return refused(404, 'not_found');
      },
    },
    answers: {
      '/media/media_photo': () => {
        const saved = () => alone({ altText: 'At night' });
        server.own = saved;
        server.onSave();
        return saved();
      },
    },
  });
  fireEvent.click(await screen.findByRole('button', TILE));
  const alt = await screen.findByRole('textbox', { name: 'Alt text' });
  fireEvent.change(alt, { target: { value: 'At night' } });
  return { server, alt };
}

// Coming back to the browser tab reads the library again.
async function comeBack(server: { readonly listReads: number }) {
  const before = server.listReads;
  act(() => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
  await waitFor(() => expect(server.listReads).toBe(before + 1));
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
}

const altText = () => screen.queryByRole('textbox', { name: 'Alt text' });

async function makeUnlisted(gets: Record<string, () => Response>) {
  mountMedia({
    gets: { '/media': () => Response.json({ items: [NEWER], nextCursor: 'media_newer' }), ...gets },
  });
  const dialog = await open();
  await type(dialog, 'Headline', 'Any');
  fireEvent.click(dialog.getByRole('button', { name: 'Add to library' }));
}

describe('the open panel of the media library', () => {
  it('asks for its asset alone only once the list no longer has it', async () => {
    const { server, alt } = await typeInPanel();
    await comeBack(server);
    expect(server.ownReads).toBe(0);
    expect(altText()).toBe(alt);
  });

  it('stays with what is typed when newer uploads push its asset off the list', async () => {
    const { server, alt } = await typeInPanel();
    server.items = [NEWER];
    await comeBack(server);
    expect(screen.queryByRole('button', TILE)).toBeNull();
    expect(server.ownReads).toBe(1);
    expect(altText()).toBe(alt);
    expect(alt).toHaveProperty('value', 'At night');
    fireEvent.click(screen.getByRole('button', { name: 'Save alt text' }));
    await screen.findByRole('link', { name: 'Create post with this image' });
    expect(altText()).toBe(alt);
  });

  it('shows a save that is done while its asset is still being read', async () => {
    const { server, alt } = await typeInPanel();
    server.items = [NEWER];
    let answer = () => {};
    server.own = () =>
      new Promise((resolve) => {
        answer = () => resolve(alone({}));
      });
    await comeBack(server);
    fireEvent.click(screen.getByRole('button', { name: 'Save alt text' }));
    await waitFor(() => expect(server.ownReads).toBe(2));
    answer();
    await screen.findByRole('link', { name: 'Create post with this image' });
    expect(alt).toHaveProperty('value', 'At night');
  });

  it('shows a save whose own read of the list leaves its asset out', async () => {
    const { server, alt } = await typeInPanel();
    server.onSave = () => {
      server.items = [NEWER];
      server.own = () => new Promise(() => {});
    };
    fireEvent.click(screen.getByRole('button', { name: 'Save alt text' }));
    await waitFor(() => expect(server.ownReads).toBe(1));
    await screen.findByRole('link', { name: 'Create post with this image' });
    expect(alt).toHaveProperty('value', 'At night');
  });

  it('shows a removed AI label when the next read of the list leaves its asset out', async () => {
    let items = [{ ...PHOTO, aiGenerated: true }];
    const own = vi.fn(() => refused(403, 'forbidden'));
    mountMedia({
      gets: {
        '/media': () => {
          const page = Response.json({ items, nextCursor: null });
          return new Promise((resolve) => setTimeout(() => resolve(page), 5));
        },
        '/media/media_photo': own,
      },
      answers: {
        '/media/media_photo/ai-generated': () => {
          items = [NEWER];
          return alone({ aiGenerated: false });
        },
      },
    });
    fireEvent.click(await screen.findByRole('button', TILE));
    fireEvent.click(await screen.findByRole('button', { name: 'Remove AI label' }));
    await waitFor(() => expect(own).toHaveBeenCalled());
    expect(altText()).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Remove AI label' })).toBeNull();
  });

  it('shows a save while its asset cannot be read', async () => {
    const { server, alt } = await typeInPanel();
    server.items = [NEWER];
    server.own = () => refused(403, 'forbidden');
    server.onSave = () => {
      server.own = () => refused(403, 'forbidden');
    };
    await comeBack(server);
    fireEvent.click(screen.getByRole('button', { name: 'Save alt text' }));
    await screen.findByRole('link', { name: 'Create post with this image' });
    expect(alt).toHaveProperty('value', 'At night');
  });

  it.each([
    [0, 3, 'Used in 3 posts'],
    [2, 1, 'Used in 1 post'],
    [80, 50, 'Used in 80 posts'],
  ])('counts the posts anew: %i before, %i read now', async (before, now, text) => {
    const { server } = await typeInPanel();
    server.items = [{ ...PHOTO, usageCount: before }];
    await comeBack(server);
    server.items = [NEWER];
    server.posts = now;
    await comeBack(server);
    expect(screen.getByText(text)).toBeDefined();
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveProperty('disabled', true);
  });

  it('can be deleted once no post uses its asset any more', async () => {
    const { server } = await typeInPanel();
    server.items = [{ ...PHOTO, usageCount: 1 }];
    await comeBack(server);
    server.items = [NEWER];
    await comeBack(server);
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveProperty('disabled', false);
  });

  it('opens at once for a made image that is on a later page', async () => {
    await makeUnlisted({
      '/media/media_new': () => alone({ id: 'media_new', altText: 'Made' }),
    });
    await waitFor(() => expect(altText()).toHaveProperty('value', 'Made'));
    expect(screen.getByRole('button', { name: 'Make again with a change' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveProperty('disabled', false);
  });

  it('opens for a made image that cannot be read', async () => {
    const down = vi.fn(() => refused(403, 'forbidden'));
    await makeUnlisted({ '/media/media_new': down });
    await waitFor(() => expect(down).toHaveBeenCalled());
    expect(await screen.findByRole('textbox', { name: 'Alt text' })).toHaveProperty(
      'value',
      'New words.',
    );
  });

  it('offers no deletion while the posts of a made image cannot be read', async () => {
    await makeUnlisted({
      '/media/media_new': () => alone({ id: 'media_new', altText: 'Made' }),
      '/media/media_new/usage': () => refused(403, 'forbidden'),
    });
    await waitFor(() => expect(altText()).toHaveProperty('value', 'Made'));
    await screen.findByText('Something went wrong. Try again.');
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  });

  it('stays when its asset cannot be read', async () => {
    const { server, alt } = await typeInPanel();
    server.items = [NEWER];
    server.own = () => refused(403, 'forbidden');
    await comeBack(server);
    expect(server.ownReads).toBe(1);
    expect(altText()).toBe(alt);
    expect(alt).toHaveProperty('value', 'At night');
  });

  it('keeps words that match an earlier read of its asset', async () => {
    const { server, alt } = await typeInPanel();
    const byOther = { ...PHOTO, altText: 'By someone else' };
    fireEvent.change(alt, { target: { value: PHOTO.altText } });
    server.items = [NEWER];
    await comeBack(server);
    server.items = [byOther];
    await comeBack(server);
    expect(alt).toHaveProperty('value', byOther.altText);
    fireEvent.change(alt, { target: { value: PHOTO.altText } });
    server.items = [NEWER];
    server.own = () => alone(byOther);
    await comeBack(server);
    expect(alt).toHaveProperty('value', PHOTO.altText);
  });

  it.each([
    ['was deleted', () => refused(404, 'not_found')],
    ['was rejected', () => alone({ state: 'rejected' })],
    ['is a duplicate', () => alone({ duplicateOf: NEWER.id })],
  ])('closes for good when its asset %s', async (_, own) => {
    const { server } = await typeInPanel();
    server.items = [NEWER];
    server.own = own;
    await comeBack(server);
    expect(screen.queryByRole('dialog')).toBeNull();
    await comeBack(server);
    expect(server.ownReads).toBe(1);
    fireEvent.click(screen.getByRole('button', NEWER_TILE));
    expect(altText()).toHaveProperty('value', 'A lamp');
  });
});
