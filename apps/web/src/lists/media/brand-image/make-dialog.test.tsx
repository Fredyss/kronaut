// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../../app.tsx';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { CATALOGUE, PICTURE, refusal, STYLE } from '../../../records/brands/style/testing.ts';

afterEach(cleanup);

const WS = '/v1/workspaces/ws_1';
const BRAND = { id: 'brand_a', name: 'Acme', slug: 'acme', archivedAt: null, channelCount: 0 };

function asset(id: string, altText: string, brandImage = false) {
  return {
    id,
    kind: 'image',
    mime: 'image/jpeg',
    bytes: 1000,
    width: 1080,
    height: 1350,
    durationMs: null,
    frameRate: null,
    sha256: 'a'.repeat(64),
    state: 'ready',
    aiGenerated: false,
    altText,
    createdAt: '2026-10-20T08:00:00.000Z',
    rejectedReason: null,
    duplicateOf: null,
    usageCount: 0,
    brandImage,
    previewUrl: null,
  };
}

const PHOTO = asset('media_photo', 'A lamp');
const MADE = asset('media_made', 'Old words.', true);
const NEW = asset('media_new', 'New words.', true);
const NOTE = {
  mediaId: MADE.id,
  brandId: 'brand_a',
  styleVersion: 2,
  layout: 'headline',
  layoutVersion: 1,
  format: 'square',
  background: 'dark',
  texts: { headline: 'Old words' },
  photoId: PHOTO.id,
  agentWords: true,
};

interface Setup {
  readonly role?: string;
  readonly styles?: readonly unknown[];
  readonly answers?: Readonly<Record<string, () => Response>>;
}

function mount({ role = 'editor', styles = [STYLE], answers = {} }: Setup = {}) {
  const sent: { route: string; body: unknown }[] = [];
  const items = [PHOTO, MADE];
  const me = {
    user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
    workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
  };
  const reads: Readonly<Record<string, () => unknown>> = {
    '/v1/me': () => me,
    '/brands': () => ({ items: [BRAND] }),
    '/brand-styles': () => ({ items: styles, catalogue: CATALOGUE }),
    '/media': () => ({ items, nextCursor: null }),
    '/brand-images/media_made': () => NOTE,
    '/media/media_made/usage': () => ({ items: [] }),
    '/media/media_new/usage': () => ({ items: [] }),
  };
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const path = new URL(request.url).pathname.replace(WS, '');
      if (request.method === 'GET') {
        const read = reads[path];
        return read === undefined ? refusal(404, 'not_found') : Response.json(read());
      }
      sent.push({ route: path, body: await request.json() });
      const answer = answers[path];
      if (answer !== undefined) return answer();
      if (path === '/brand-images/preview') return Response.json(PICTURE);
      if (path === '/brand-images') items.unshift(NEW);
      return Response.json(path === '/media' ? PHOTO : NEW, { status: 201 });
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: ['/media'] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  return (route: string) =>
    sent.filter((request) => request.route === route).map((request) => request.body);
}

async function open() {
  fireEvent.click(await screen.findByRole('button', { name: 'Make a brand image' }));
  return within(await screen.findByRole('dialog', { name: 'Make a brand image' }));
}

async function type(dialog: Awaited<ReturnType<typeof open>>, name: string, value: string) {
  fireEvent.change(await dialog.findByRole('textbox', { name }), { target: { value } });
}

warmUp(async () => {
  mount();
  const dialog = await open();
  await dialog.findByRole('textbox', { name: 'Headline' }, COLD);
});

describe('making a brand image', () => {
  it('previews empty texts by their names, sends the texts and opens the new image', async () => {
    const bodies = mount();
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
    const bodies = mount();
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
    const bodies = mount();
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
    mount({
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
    const bodies = mount();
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

  it('offers no second make for an image that wasn’t made from a layout', async () => {
    mount();
    const [tile] = await screen.findAllByRole('button', { name: /^Image uploaded/ });
    fireEvent.click(tile as HTMLElement);
    await screen.findByRole('dialog', { name: 'Image' });
    expect(screen.queryByRole('button', { name: 'Make again with a change' })).toBeNull();
  });

  it('points to the brands while none has a style', async () => {
    mount({ styles: [] });
    const dialog = await open();
    const link = await dialog.findByRole('link', { name: 'Go to brands' });
    expect(link.getAttribute('href')).toBe('/settings/brands');
  });

  it('is not offered to a viewer', async () => {
    mount({ role: 'viewer' });
    await screen.findAllByRole('button', { name: /^Image uploaded/ });
    expect(screen.queryByRole('button', { name: 'Make a brand image' })).toBeNull();
  });
});
