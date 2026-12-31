// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, clearToasts, warmUp } from '../../composer/compose/testing.tsx';
import { mountMedia, PHOTO } from './brand-image/testing.tsx';

const LABELLED = { ...PHOTO, aiGenerated: true };
const OTHER = { ...PHOTO, id: 'media_other', altText: '', createdAt: '2026-10-22T08:00:00.000Z' };
const TILE = { name: 'Image uploaded Oct 20, 2026' };
const OTHER_TILE = { name: 'Image uploaded Oct 22, 2026' };

afterEach(() => {
  cleanup();
  clearToasts();
});

warmUp(async () => {
  mountMedia();
  await screen.findAllByRole('button', TILE, COLD);
});

const listOf = (...items: object[]) => Response.json({ items, nextCursor: null });
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 30)));
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const altText = () => screen.findByRole('textbox', { name: 'Alt text' });

function held() {
  const waiting: ((answer: Response) => void)[] = [];
  const ask = () => new Promise<Response>((resolve) => waiting.push(resolve));
  const asked = (at: number) => waitFor(() => expect(waiting.length).toBeGreaterThan(at));
  const answer = async (at: number, response: Response) => {
    await asked(at);
    waiting[at]?.(response);
    await settle();
  };
  return { ask, asked, answer };
}

function library(items: object[]) {
  const [lists, writes, labels] = [held(), held(), held()];
  let first = true;
  mountMedia({
    gets: {
      '/media': () => {
        if (!first) return lists.ask();
        first = false;
        return listOf(...items);
      },
      '/media/media_photo': () =>
        Response.json({ error: { code: 'forbidden', message: '' } }, { status: 403 }),
      '/media/media_photo/usage': () => Response.json({ items: [] }),
      '/media/media_other/usage': () => Response.json({ items: [] }),
    },
    answers: { '/media/media_photo': writes.ask, '/media/media_photo/ai-generated': labels.ask },
  });
  return { lists, writes, labels };
}

async function openPhoto() {
  fireEvent.click(await screen.findByRole('button', TILE));
  return await altText();
}

describe('an answer of the media library that comes late', () => {
  it('brings no old alt text in a list whose first read began before the save', async () => {
    const { lists, writes } = library([PHOTO]);
    fireEvent.change(await openPhoto(), { target: { value: 'At night' } });
    click('Save alt text');
    click('Close');
    click('Images');
    await writes.answer(0, Response.json({ ...PHOTO, altText: 'At night' }));
    await lists.answer(0, listOf(PHOTO));
    await lists.answer(1, listOf({ ...PHOTO, altText: 'At night' }));
    expect(await openPhoto()).toHaveProperty('value', 'At night');
  });

  it('brings no deleted image in a list whose first read began before the deletion', async () => {
    const { lists, writes } = library([PHOTO, OTHER]);
    await openPhoto();
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    click('Delete file');
    click('Close');
    click('Images');
    await writes.answer(0, new Response(null, { status: 204 }));
    await lists.answer(0, listOf(PHOTO, OTHER));
    await lists.answer(1, listOf(OTHER));
    expect(screen.getByRole('button', OTHER_TILE)).toBeDefined();
    expect(screen.queryByRole('button', TILE)).toBeNull();
  });

  it('brings no old alt text with the answer of the AI label', async () => {
    const { writes, labels } = library([LABELLED]);
    const alt = await openPhoto();
    fireEvent.change(alt, { target: { value: 'At night' } });
    click('Remove AI label');
    click('Save alt text');
    await writes.answer(0, Response.json({ ...PHOTO, altText: 'At night' }));
    await labels.answer(0, Response.json(PHOTO));
    expect(alt).toHaveProperty('value', 'At night');
    expect(screen.queryByRole('button', { name: 'Remove AI label' })).toBeNull();
  });

  it('brings no removed AI label with the answer of the alt text', async () => {
    const { writes, labels } = library([LABELLED]);
    fireEvent.change(await openPhoto(), { target: { value: 'At night' } });
    click('Save alt text');
    click('Remove AI label');
    await labels.answer(0, Response.json(PHOTO));
    await writes.answer(0, Response.json({ ...LABELLED, altText: 'At night' }));
    await screen.findByText('Alt text saved.');
    expect(screen.queryByRole('button', { name: 'Remove AI label' })).toBeNull();
  });

  it('brings no old alt text either once the list left the asset out', async () => {
    const { lists, writes, labels } = library([LABELLED]);
    const alt = await openPhoto();
    fireEvent.change(alt, { target: { value: 'At night' } });
    click('Remove AI label');
    click('Save alt text');
    await writes.answer(0, Response.json({ ...PHOTO, altText: 'At night' }));
    await lists.answer(0, listOf(OTHER));
    await labels.answer(0, Response.json(PHOTO));
    await screen.findByRole('link', { name: 'Create post with this image' });
    expect(alt.isConnected).toBe(true);
    expect(alt).toHaveProperty('value', 'At night');
  });

  it('changes no other image that was opened meanwhile', async () => {
    const { labels } = library([LABELLED, { ...OTHER, aiGenerated: true }]);
    await openPhoto();
    click('Remove AI label');
    await labels.asked(0);
    fireEvent.click(screen.getByRole('button', OTHER_TILE));
    await labels.answer(0, Response.json(PHOTO));
    await screen.findByText('AI label removed.');
    expect(screen.getByRole('button', { name: 'Remove AI label' })).toBeDefined();
  });

  it('closes no other panel when a deletion is done', async () => {
    const { writes } = library([PHOTO, OTHER]);
    await openPhoto();
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    click('Delete file');
    click('Close');
    fireEvent.click(screen.getByRole('button', OTHER_TILE));
    const alt = await altText();
    fireEvent.change(alt, { target: { value: 'Typed' } });
    await writes.answer(0, new Response(null, { status: 204 }));
    await screen.findByText('File deleted.');
    expect(alt.isConnected).toBe(true);
    expect(alt).toHaveProperty('value', 'Typed');
  });
});
