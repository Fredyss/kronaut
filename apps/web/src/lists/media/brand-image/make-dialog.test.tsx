// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { refusal, STYLE } from '../../../records/brands/style/testing.tsx';
import { BRAND, mountMedia, open, PHOTO, type } from './testing.tsx';

afterEach(cleanup);

warmUp(async () => {
  mountMedia();
  const dialog = await open();
  await dialog.findByRole('textbox', { name: 'Headline' }, COLD);
});

describe('making a brand image', () => {
  it('previews empty texts by their names, sends the texts and opens the new image', async () => {
    const bodies = mountMedia();
    const dialog = await open();
    const submit = await dialog.findByRole('button', { name: 'Add to library' });
    expect(submit).toHaveProperty('disabled', true);
    await waitFor(() => expect(bodies('/brand-images/preview')).toHaveLength(1));
    expect(bodies('/brand-images/preview')[0]).toMatchObject({ texts: { headline: 'Headline' } });
    await type(dialog, 'Headline', ' New words ');
    fireEvent.click(dialog.getByRole('button', { name: 'Square' }));
    fireEvent.click(dialog.getByRole('button', { name: 'Light color' }));
    fireEvent.click(submit);
    const panel = within(await screen.findByRole('dialog', { name: 'Image' }));
    expect(panel.getByRole('textbox', { name: 'Alt text' })).toHaveProperty('value', 'New words.');
    expect(bodies('/brand-images')).toEqual([
      {
        brandId: 'brand_a',
        layout: 'headline',
        format: 'square',
        background: 'light',
        texts: { headline: 'New words' },
      },
    ]);
  });

  it('needs a photo where the layout does', async () => {
    const bodies = mountMedia();
    const dialog = await open();
    fireEvent.change(await dialog.findByRole('combobox', { name: 'Layout' }), {
      target: { value: 'photo' },
    });
    await type(dialog, 'Headline', 'Lamps');
    expect(dialog.queryByRole('radio', { name: 'No photo' })).toBeNull();
    const submit = dialog.getByRole('button', { name: 'Add to library' });
    expect(submit).toHaveProperty('disabled', true);
    fireEvent.click(await dialog.findByRole('radio', { name: 'A lamp' }));
    fireEvent.click(submit);
    await screen.findByRole('dialog', { name: 'Image' });
    expect(bodies('/brand-images')).toMatchObject([{ layout: 'photo', photoId: 'media_photo' }]);
  });

  it('uploads a photo with its AI label and picks it', async () => {
    const bodies = mountMedia();
    const dialog = await open();
    const input = await dialog.findByLabelText('Upload a photo', { selector: 'input' });
    fireEvent.click(dialog.getByRole('checkbox', { name: 'The photo I upload was made with AI' }));
    const file = new File([new Uint8Array([255, 216])], 'lamp.jpg', { type: 'image/jpeg' });
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() =>
      expect(dialog.getByRole('radio', { name: 'A lamp' })).toHaveProperty('checked', true),
    );
    expect(bodies('/media')).toEqual([
      { filename: 'lamp.jpg', dataBase64: '/9g=', aiGenerated: true },
    ]);
  });

  it.each([
    [
      { path: 'body.texts.headline', code: 'text_too_long', limit: 42 },
      'Too long for this layout. Characters that fit: 42.',
    ],
    [
      { path: 'body.texts.headline', code: 'character_missing', character: '你' },
      `The brand's font doesn't have the character “你”.`,
    ],
  ])('says at the text what is wrong with it: $code', async (detail, message) => {
    mountMedia({
      answers: { '/brand-images/preview': () => refusal(422, 'unprocessable', detail) },
    });
    const dialog = await open();
    await type(dialog, 'Headline', 'Any');
    expect(await dialog.findByText(message)).toBeDefined();
    const field = dialog.getByRole('textbox', { name: 'Headline' });
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(dialog.getByRole('button', { name: 'Add to library' })).toHaveProperty('disabled', true);
  });

  it('makes an image again from its note and says whose words it has', async () => {
    const bodies = mountMedia();
    const [, tile] = await screen.findAllByRole('button', { name: /^Image uploaded/ });
    fireEvent.click(tile as HTMLElement);
    fireEvent.click(await screen.findByRole('button', { name: 'Make again with a change' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Make a brand image' }));
    expect(await dialog.findByText(/An agent wrote words in this image/)).toBeDefined();
    await type(dialog, 'Headline', 'New words');
    fireEvent.click(dialog.getByRole('button', { name: 'Add to library' }));
    await waitFor(() => expect(bodies('/brand-images')).toHaveLength(1));
    expect(bodies('/brand-images')[0]).toEqual({
      brandId: 'brand_a',
      layout: 'headline',
      format: 'square',
      background: 'dark',
      texts: { headline: 'New words' },
      photoId: 'media_photo',
      basedOn: 'media_made',
    });
  });

  it('starts a post with a library image, for roles that draft', async () => {
    mountMedia();
    const [tile] = await screen.findAllByRole('button', { name: /^Image uploaded/ });
    fireEvent.click(tile as HTMLElement);
    const link = await screen.findByRole('link', { name: 'Create post with this image' });
    expect(link.getAttribute('href')).toBe('/compose?image=media_photo');
    const alt = screen.getByRole('textbox', { name: 'Alt text' });
    fireEvent.change(alt, { target: { value: 'A lamp at night' } });
    expect(screen.queryByRole('link', { name: 'Create post with this image' })).toBeNull();
    expect(screen.getByText('Save the alt text first, so the post gets it.')).toBeDefined();
    fireEvent.change(alt, { target: { value: 'A lamp ' } });
    expect(screen.getByRole('link', { name: 'Create post with this image' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Save alt text' })).toHaveProperty('disabled', true);
    cleanup();
    mountMedia({ role: 'viewer' });
    const [seen] = await screen.findAllByRole('button', { name: /^Image uploaded/ });
    fireEvent.click(seen as HTMLElement);
    await screen.findByRole('dialog', { name: 'Image' });
    expect(screen.queryByRole('link', { name: 'Create post with this image' })).toBeNull();
  });

  it('takes an alt text with the same letters in another form as saved', async () => {
    const [stored, typed] = ['Caf\u00e9', 'Cafe\u0301'];
    const items = [{ ...PHOTO, altText: stored }];
    mountMedia({ gets: { '/media': () => Response.json({ items, nextCursor: null }) } });
    fireEvent.click(await screen.findByRole('button', { name: /^Image uploaded/ }));
    const alt = await screen.findByRole('textbox', { name: 'Alt text' });
    fireEvent.change(alt, { target: { value: typed } });
    expect(screen.getByRole('link', { name: 'Create post with this image' })).toBeDefined();
  });

  it('keeps the words typed while the alt text is saved, and shows it as stored', async () => {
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
    fireEvent.blur(alt);
    expect(alt).toHaveProperty('value', 'At night, lit');
  });

  it('offers no second make for an image that wasn’t made from a layout', async () => {
    mountMedia();
    const [tile] = await screen.findAllByRole('button', { name: /^Image uploaded/ });
    fireEvent.click(tile as HTMLElement);
    await screen.findByRole('dialog', { name: 'Image' });
    expect(screen.queryByRole('button', { name: 'Make again with a change' })).toBeNull();
  });

  it('points to the brands while none has a style', async () => {
    mountMedia({ styles: () => [] });
    const dialog = await open();
    const link = await dialog.findByRole('link', { name: 'Go to brands' });
    expect(link.getAttribute('href')).toBe('/settings/brands');
  });

  it('is not offered to a viewer', async () => {
    mountMedia({ role: 'viewer' });
    await screen.findAllByRole('button', { name: /^Image uploaded/ });
    expect(screen.queryByRole('button', { name: 'Make a brand image' })).toBeNull();
  });

  it('asks for a brand when the one of the old image is gone', async () => {
    const other = { ...STYLE, brandId: 'brand_b' };
    const brands = [
      { ...BRAND, archivedAt: '2026-10-21T08:00:00.000Z' },
      { ...BRAND, id: 'brand_b', name: 'Bolt' },
    ];
    const bodies = mountMedia({ brands, styles: () => [STYLE, other] });
    const [, tile] = await screen.findAllByRole('button', { name: /^Image uploaded/ });
    fireEvent.click(tile as HTMLElement);
    fireEvent.click(await screen.findByRole('button', { name: 'Make again with a change' }));
    const dialog = within(await screen.findByRole('dialog', { name: 'Make a brand image' }));
    expect(await dialog.findByText(/^The brand of this image is archived/)).toBeDefined();
    expect(dialog.queryByRole('button', { name: 'Add to library' })).toBeNull();
    fireEvent.change(dialog.getByRole('combobox', { name: 'Brand' }), {
      target: { value: 'brand_b' },
    });
    const submit = await dialog.findByRole('button', { name: 'Add to library' });
    expect(document.activeElement).toBe(dialog.getByRole('combobox', { name: 'Brand' }));
    fireEvent.click(submit);
    await waitFor(() => expect(bodies('/brand-images')).toHaveLength(1));
    expect(bodies('/brand-images')[0]).toMatchObject({
      brandId: 'brand_b',
      texts: { headline: 'Old words' },
    });
  });

  it('counts a whole emoji as one and says at once when a text is too long', async () => {
    mountMedia();
    const dialog = await open();
    await type(dialog, 'Headline', '😀'.repeat(120));
    expect(dialog.getByText('120/120')).toBeDefined();
    const submit = dialog.getByRole('button', { name: 'Add to library' });
    expect(submit).toHaveProperty('disabled', false);
    await type(dialog, 'Headline', '😀'.repeat(121));
    expect(dialog.getByText('Too long for this layout. Characters that fit: 120.')).toBeDefined();
    expect(submit).toHaveProperty('disabled', true);
  });

  it('says why an image is refused for good, instead of asking to try again', async () => {
    mountMedia({ answers: { '/brand-images': () => refusal(403, 'forbidden') } });
    const dialog = await open();
    await type(dialog, 'Headline', 'Lamps');
    fireEvent.click(dialog.getByRole('button', { name: 'Add to library' }));
    expect(await dialog.findByText(/^This request was blocked/)).toBeDefined();
    expect(dialog.queryByText(/Try again shortly/)).toBeNull();
  });

  it('asks a slow image once and a busy server again', async () => {
    const slow = { path: 'body', code: 'took_too_long' };
    const late = mountMedia({
      answers: { '/brand-images/preview': () => refusal(503, 'unavailable', slow) },
    });
    const dialog = await open();
    expect(await dialog.findByText(/^The image can't be drawn right now/)).toBeDefined();
    expect(late('/brand-images/preview')).toHaveLength(1);
    cleanup();
    const busy = mountMedia({
      answers: { '/brand-images/preview': () => refusal(503, 'unavailable') },
    });
    await open();
    await waitFor(() => expect(busy('/brand-images/preview')).toHaveLength(2), COLD);
  });

  it('is not offered to a member who can’t open the library', async () => {
    mountMedia({ gets: { '/media': () => refusal(403, 'forbidden') } });
    await screen.findByRole('alert');
    expect(screen.queryByRole('button', { name: 'Make a brand image' })).toBeNull();
  });

  it('says that a needed text is missing when nothing of it can be seen', async () => {
    const detail = { path: 'body.texts.headline', code: 'text_missing' };
    mountMedia({
      answers: { '/brand-images/preview': () => refusal(422, 'unprocessable', detail) },
    });
    const dialog = await open();
    await type(dialog, 'Headline', '\u200b');
    expect(dialog.getByRole('button', { name: 'Add to library' })).toHaveProperty('disabled', true);
    expect(await dialog.findByText('Write something here.')).toBeDefined();
  });
});
