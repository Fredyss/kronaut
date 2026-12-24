// @vitest-environment happy-dom
import { focusManager } from '@tanstack/react-query';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';
import { mountMedia, PHOTO } from './brand-image/testing.tsx';

const TILE = { name: /^Image uploaded/ };
const START = { name: 'Create post with this image' };

afterEach(() => {
  cleanup();
  focusManager.setFocused(undefined);
});

warmUp(async () => {
  mountMedia();
  await screen.findAllByRole('button', TILE, COLD);
});

function library() {
  const image = { altText: 'A lamp' };
  let finish = () => {};
  const bodies = mountMedia({
    gets: {
      '/media': () => Response.json({ items: [{ ...PHOTO, ...image }], nextCursor: null }),
    },
    answers: {
      '/media/media_photo': () =>
        new Promise((resolve) => {
          finish = () => resolve(Response.json({ ...PHOTO, ...image }));
        }),
    },
  });
  return {
    bodies,
    image,
    answer: (stored: string) => {
      image.altText = stored;
      finish();
    },
  };
}

async function openPanel() {
  fireEvent.click(await screen.findByRole('button', TILE));
  return await screen.findByRole('textbox', { name: 'Alt text' });
}

// Coming back to the browser tab reads the library again.
function comeBack() {
  act(() => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
}

const saveButton = () => screen.getByRole('button', { name: 'Save alt text' });

describe('the alt text of a library image', () => {
  it('takes an alt text with the same letters in another form as saved', async () => {
    const [stored, typed] = ['Caf\u00e9', 'Cafe\u0301'];
    const items = [{ ...PHOTO, altText: stored }];
    mountMedia({ gets: { '/media': () => Response.json({ items, nextCursor: null }) } });
    fireEvent.click(await screen.findByRole('button', { name: /^Image uploaded/ }));
    const alt = await screen.findByRole('textbox', { name: 'Alt text' });
    fireEvent.change(alt, { target: { value: typed } });
    expect(screen.getByRole('link', { name: 'Create post with this image' })).toBeDefined();
  });

  it('keeps the words typed while the alt text is saved, and starts no post meanwhile', async () => {
    let altText = 'A lamp';
    let answer = () => {};
    const save = (stored: string) =>
      new Promise<Response>((resolve) => {
        answer = () => {
          altText = stored;
          resolve(Response.json({ ...PHOTO, altText }));
        };
      });
    const stored = ['At night', 'At night, lit'];
    mountMedia({
      gets: {
        '/media': () => Response.json({ items: [{ ...PHOTO, altText }], nextCursor: null }),
      },
      answers: { '/media/media_photo': () => save(stored.shift() ?? '') },
    });
    fireEvent.click(await screen.findByRole('button', { name: /^Image uploaded/ }));
    const alt = await screen.findByRole('textbox', { name: 'Alt text' });
    const button = screen.getByRole('button', { name: 'Save alt text' });
    const locked = (disabled: boolean) =>
      waitFor(() => expect(button).toHaveProperty('disabled', disabled));
    fireEvent.change(alt, { target: { value: 'At night' } });
    fireEvent.click(button);
    await locked(true);
    fireEvent.change(alt, { target: { value: 'At night, lit ' } });
    answer();
    await locked(false);
    expect(alt).toHaveProperty('value', 'At night, lit ');
    fireEvent.click(button);
    await locked(true);
    fireEvent.change(alt, { target: { value: 'At night' } });
    expect(screen.queryByRole('link', { name: 'Create post with this image' })).toBeNull();
    fireEvent.change(alt, { target: { value: 'At night, lit ' } });
    answer();
    await screen.findByRole('link', { name: 'Create post with this image' });
    expect(alt).toHaveProperty('value', 'At night, lit ');
  });

  it('shows what someone else stored after a save that ended with a space', async () => {
    const { image, answer, bodies } = library();
    const alt = await openPanel();
    fireEvent.change(alt, { target: { value: 'At night ' } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(saveButton()).toHaveProperty('disabled', true));
    answer('At night');
    await screen.findByRole('link', START);
    image.altText = 'By someone else';
    comeBack();
    await waitFor(() => expect(alt).toHaveProperty('value', 'By someone else'));
    expect(bodies('/media/media_photo')).toEqual([{ altText: 'At night' }]);
  });

  it('shows what someone else stored while only a space at the end differs', async () => {
    const { image } = library();
    const alt = await openPanel();
    fireEvent.change(alt, { target: { value: 'A lamp ' } });
    image.altText = 'By someone else';
    comeBack();
    await waitFor(() => expect(alt).toHaveProperty('value', 'By someone else'));
  });

  it('keeps the old words when they are typed back during a save', async () => {
    const { answer } = library();
    const alt = await openPanel();
    fireEvent.change(alt, { target: { value: 'At night' } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(saveButton()).toHaveProperty('disabled', true));
    fireEvent.change(alt, { target: { value: 'A lamp' } });
    answer('At night');
    await waitFor(() => expect(saveButton()).toHaveProperty('disabled', false));
    expect(alt).toHaveProperty('value', 'A lamp');
    expect(screen.queryByRole('link', START)).toBeNull();
  });

  it('starts no post while a save from an earlier look at the image runs', async () => {
    const { answer } = library();
    fireEvent.change(await openPanel(), { target: { value: 'At night' } });
    fireEvent.click(saveButton());
    await waitFor(() => expect(saveButton()).toHaveProperty('disabled', true));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    const alt = await openPanel();
    expect(screen.queryByRole('link', START)).toBeNull();
    fireEvent.change(alt, { target: { value: 'At noon' } });
    expect(saveButton()).toHaveProperty('disabled', true);
    answer('At night');
    await waitFor(() => expect(saveButton()).toHaveProperty('disabled', false));
    expect(alt).toHaveProperty('value', 'At noon');
  });
});
