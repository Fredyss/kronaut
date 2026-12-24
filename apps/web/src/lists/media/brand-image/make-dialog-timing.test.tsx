// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { COLD, clearToasts, warmUp } from '../../../composer/compose/testing.tsx';
import { held, refusal, STYLE } from '../../../records/brands/style/testing.tsx';
import { mountMedia, open, PHOTO, type } from './testing.tsx';

vi.mock('../../../base/api/retry.ts', async (original) => {
  const retry = await original<typeof import('../../../base/api/retry.ts')>();
  const sleep: typeof retry.sleep = (_ms, signal) => retry.sleep(20, signal);
  return { ...retry, sleep };
});

const FILE = new File([new Uint8Array([255, 216])], 'lamp.jpg', { type: 'image/jpeg' });

afterEach(() => {
  cleanup();
  clearToasts();
});

warmUp(async () => {
  mountMedia();
  const dialog = await open();
  await dialog.findByRole('textbox', { name: 'Headline' }, COLD);
});

type Dialog = Awaited<ReturnType<typeof open>>;

function upload(dialog: Dialog) {
  const input = dialog.getByLabelText('Upload a photo', { selector: 'input' });
  fireEvent.change(input, { target: { files: [FILE] } });
}

describe('the brand image dialog while something is under way', () => {
  it('waits for a photo that is still uploading', async () => {
    const photo = held();
    const bodies = mountMedia({ answers: { '/media': photo.answer } });
    const dialog = await open();
    await type(dialog, 'Headline', 'Lamps');
    const submit = dialog.getByRole('button', { name: 'Add to library' });
    expect(submit).toHaveProperty('disabled', false);
    upload(dialog);
    await waitFor(() => expect(submit).toHaveProperty('disabled', true));
    photo.give(Response.json(PHOTO, { status: 201 }));
    await waitFor(() => expect(submit).toHaveProperty('disabled', false));
    fireEvent.click(submit);
    await waitFor(() => expect(bodies('/brand-images')).toHaveLength(1));
    expect(bodies('/brand-images')[0]).toMatchObject({ photoId: 'media_photo' });
  });

  it('sends a photo and an image again by itself while the server is busy', async () => {
    const [photos, images] = [[1, 2], [1]];
    const answer = (busy: number[], done: object) => () =>
      busy.pop() === undefined ? Response.json(done, { status: 201 }) : refusal(503, 'unavailable');
    const bodies = mountMedia({
      answers: { '/media': answer(photos, PHOTO), '/brand-images': answer(images, PHOTO) },
    });
    const dialog = await open();
    await type(dialog, 'Headline', 'Lamps');
    upload(dialog);
    const picked = () => dialog.getByRole('radio', { name: 'A lamp' });
    await waitFor(() => expect(picked()).toHaveProperty('checked', true));
    expect(bodies('/media')).toHaveLength(3);
    fireEvent.click(dialog.getByRole('button', { name: 'Add to library' }));
    await screen.findByRole('dialog', { name: 'Image' });
    expect(bodies('/brand-images')).toHaveLength(2);
  });

  it('stops sending an image again once the dialog is canceled', async () => {
    const bodies = mountMedia({ answers: { '/brand-images': () => refusal(503, 'unavailable') } });
    const dialog = await open();
    await type(dialog, 'Headline', 'Lamps');
    fireEvent.click(dialog.getByRole('button', { name: 'Add to library' }));
    await waitFor(() => expect(bodies('/brand-images').length).toBeGreaterThan(0));
    fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
    const sent = bodies('/brand-images').length;
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(bodies('/brand-images')).toHaveLength(sent);
  });

  it('stops sending a photo again once the dialog is canceled', async () => {
    const bodies = mountMedia({ answers: { '/media': () => refusal(503, 'unavailable') } });
    const dialog = await open();
    await type(dialog, 'Headline', 'Lamps');
    upload(dialog);
    await waitFor(() => expect(bodies('/media').length).toBeGreaterThan(0));
    fireEvent.click(dialog.getByRole('button', { name: 'Cancel' }));
    const sent = bodies('/media').length;
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(bodies('/media')).toHaveLength(sent);
  });

  it('leaves a new dialog open when the image of a canceled one is made', async () => {
    const image = held();
    const bodies = mountMedia({ answers: { '/brand-images': image.answer } });
    const first = await open();
    await type(first, 'Headline', 'Lamps');
    fireEvent.click(first.getByRole('button', { name: 'Add to library' }));
    await waitFor(() => expect(bodies('/brand-images')).toHaveLength(1));
    fireEvent.click(first.getByRole('button', { name: 'Cancel' }));
    const second = await open();
    await type(second, 'Headline', 'Chairs');
    image.give(Response.json(PHOTO, { status: 201 }));
    await screen.findByText('The image is in the media library.');
    expect(second.getByRole('textbox', { name: 'Headline' })).toHaveProperty('value', 'Chairs');
    expect(screen.getByRole('dialog', { name: 'Make a brand image' })).toBeDefined();
  });

  it('sends an unconfirmed image again only once a photo has finished uploading', async () => {
    const photo = held();
    mountMedia({
      answers: { '/media': photo.answer, '/brand-images': () => refusal(500, 'internal') },
    });
    const dialog = await open();
    await type(dialog, 'Headline', 'Lamps');
    fireEvent.click(dialog.getByRole('button', { name: 'Add to library' }));
    const again = await dialog.findByRole('button', { name: 'Try again' });
    await waitFor(() => expect(again).toHaveProperty('disabled', false));
    upload(dialog);
    await waitFor(() => expect(again).toHaveProperty('disabled', true));
  });

  it('reads the styles again each time it opens', async () => {
    let styles: readonly unknown[] = [];
    mountMedia({ styles: () => styles });
    const empty = await open();
    await empty.findByRole('link', { name: 'Go to brands' });
    fireEvent.click(empty.getByRole('button', { name: 'Close' }));
    styles = [STYLE];
    const dialog = await open();
    expect(await dialog.findByRole('textbox', { name: 'Headline' })).toBeDefined();
  });

  it('shows no form from older styles while they are read again', async () => {
    const second = held();
    let reads = 0;
    mountMedia({
      gets: {
        '/brand-styles': () => {
          reads += 1;
          return reads === 1 ? null : second.answer();
        },
      },
    });
    const first = await open();
    await first.findByRole('textbox', { name: 'Headline' });
    fireEvent.click(first.getByRole('button', { name: 'Close' }));
    const dialog = await open();
    expect(await dialog.findByText('Loading…')).toBeDefined();
    expect(dialog.queryByRole('textbox', { name: 'Headline' })).toBeNull();
    second.give(refusal(403, 'forbidden'));
    expect(await dialog.findByRole('alert')).toBeDefined();
    expect(dialog.queryByRole('textbox', { name: 'Headline' })).toBeNull();
  });

  it('keeps the form when the note of the old image can’t be read a second time', async () => {
    let reads = 0;
    mountMedia({
      gets: {
        '/brand-images/media_made': () => {
          reads += 1;
          return reads === 1 ? null : refusal(403, 'forbidden');
        },
      },
    });
    const [, tile] = await screen.findAllByRole('button', { name: /^Image uploaded/ });
    fireEvent.click(tile as HTMLElement);
    fireEvent.click(await screen.findByRole('button', { name: 'Make again with a change' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Make a brand image' }));
    await type(dialog, 'Headline', 'Kept');
    upload(dialog);
    await waitFor(() => expect(reads).toBeGreaterThan(1));
    await waitFor(() =>
      expect(dialog.getByRole('button', { name: 'Upload a photo' })).toHaveProperty(
        'disabled',
        false,
      ),
    );
    expect(dialog.getByRole('textbox', { name: 'Headline' })).toHaveProperty('value', 'Kept');
  });
});
