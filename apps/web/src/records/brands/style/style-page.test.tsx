// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { LOGO, mountStyle, pickLogo, refusal, STYLE, save, text } from './testing.tsx';

afterEach(cleanup);

warmUp(async () => {
  mountStyle();
  await screen.findByRole('button', { name: 'Save style' }, COLD);
});

describe('the brand style page', () => {
  it('saves the changed style at the version it was read at', async () => {
    const { bodies } = mountStyle();
    expect(await save()).toHaveProperty('disabled', true);
    fireEvent.change(await text('Main'), { target: { value: '#112233' } });
    fireEvent.change(await text('Words to use'), { target: { value: 'warm, calm' } });
    fireEvent.click(await save());
    expect(await screen.findAllByText('Style saved')).toBeDefined();
    expect(bodies('PUT /brands/brand_a/style')).toEqual([
      {
        expectedVersion: 3,
        colours: { ...STYLE.colours, main: '#112233' },
        headingFont: 'syne',
        textFont: 'inter',
        logos: { onLight: LOGO.id, onDark: null },
        layouts: ['headline', 'photo'],
        tone: { ...STYLE.tone, use: ['warm', 'calm'] },
      },
    ]);
    fireEvent.change(await text('Main'), { target: { value: '#445566' } });
    fireEvent.click(await save());
    await waitFor(() => expect(bodies('PUT /brands/brand_a/style')).toHaveLength(2));
    expect(bodies('PUT /brands/brand_a/style')[1]).toMatchObject({ expectedVersion: 4 });
  });

  it('draws an example with the unsaved look, and waits while a colour is unfinished', async () => {
    const { bodies } = mountStyle();
    const image = await screen.findByRole('img', { name: "Example image in the brand's style" });
    expect(image.getAttribute('src')).toBe('data:image/jpeg;base64,AAAA');
    fireEvent.change(await text('Main'), { target: { value: '#11' } });
    expect(await screen.findByText('Fix the marked fields to see an example image.')).toBeDefined();
    fireEvent.change(await text('Main'), { target: { value: '#112233' } });
    await waitFor(() => expect(bodies('POST /brand-images/preview')).toHaveLength(2));
    expect(bodies('POST /brand-images/preview')[1]).toMatchObject({
      brandId: 'brand_a',
      layout: 'headline',
      texts: { headline: 'The new season starts today' },
      look: { colours: { main: '#112233' }, logos: { onLight: LOGO.id, onDark: null } },
    });
  });

  it('asks for the logo again when its stored file is damaged', async () => {
    const detail = { path: 'body.look.logos', code: 'logo_damaged' };
    mountStyle({
      answers: { 'POST /brand-images/preview': () => refusal(422, 'unprocessable', detail) },
    });
    const note = 'The stored file of a logo is damaged or missing. Upload the logo again.';
    expect(await screen.findByText(note)).toBeDefined();
  });

  it('names the colours text can’t be read on, until a colour changes', async () => {
    mountStyle();
    const note = /so images don't use them as a background: Accent\./;
    expect(await screen.findByText(note)).toBeDefined();
    fireEvent.change(await text('Dark'), { target: { value: '#222222' } });
    expect(screen.queryByText(note)).toBeNull();
  });

  it('keeps a changed style from being overwritten, and loads it on request', async () => {
    const other = { ...STYLE, version: 9, headingFont: 'geist' };
    const { bodies, change } = mountStyle({
      answers: { 'PUT /brands/brand_a/style': () => refusal(409, 'version_conflict') },
    });
    fireEvent.change(await text('Main'), { target: { value: '#112233' } });
    change(other);
    fireEvent.click(await save());
    expect((await screen.findByRole('alert')).textContent).toContain('Someone else changed');
    fireEvent.click(await save());
    await waitFor(() => expect(bodies('PUT /brands/brand_a/style')).toHaveLength(2));
    expect(bodies('PUT /brands/brand_a/style')[1]).toMatchObject({ expectedVersion: 3 });
    fireEvent.click(await screen.findByRole('button', { name: 'Load the saved style' }));
    await waitFor(async () => expect(await text('Main')).toHaveProperty('value', '#1F3D2B'));
    expect(screen.getByRole('combobox', { name: 'Headings' })).toHaveProperty('value', 'geist');
  });

  it('refuses a logo that is no PNG or WebP before it is sent', async () => {
    const { bodies } = mountStyle({ style: null });
    await pickLogo(new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }));
    const place = await screen.findByRole('group', { name: 'For light backgrounds' });
    expect((await within(place).findByRole('alert')).textContent).toBe(
      'A logo has to be a PNG or WebP image.',
    );
    expect(bodies('POST /brands/brand_a/logos')).toEqual([]);
  });

  it('says beside the logo why the server refused it', async () => {
    const detail = { path: 'body.dataBase64', code: 'logo_empty' };
    mountStyle({
      style: null,
      answers: { 'POST /brands/brand_a/logos': () => refusal(422, 'unprocessable', detail) },
    });
    await pickLogo(new File(['x'], 'logo.png', { type: 'image/png' }));
    const place = await screen.findByRole('group', { name: 'For light backgrounds' });
    expect((await within(place).findByRole('alert')).textContent).toBe(
      'The logo is fully transparent.',
    );
  });

  it('saves the first style once a logo is there', async () => {
    const { bodies } = mountStyle({ style: null });
    expect(await screen.findByText('Upload a logo to see an example image.')).toBeDefined();
    await pickLogo(new File(['x'], 'logo.png', { type: 'image/png' }));
    await waitFor(async () => expect(await save()).toHaveProperty('disabled', false));
    fireEvent.click(await save());
    await screen.findAllByText('Style saved');
    expect(bodies('PUT /brands/brand_a/style')).toMatchObject([
      { expectedVersion: 0, logos: { onLight: LOGO.id, onDark: null } },
    ]);
  });

  it('asks before leaving with unsaved changes', async () => {
    const { router } = mountStyle();
    fireEvent.change(await text('Main'), { target: { value: '#112233' } });
    fireEvent.click(screen.getByRole('link', { name: 'All brands' }));
    const dialog = await screen.findByRole('dialog', { name: 'Leave without saving?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Keep editing' }));
    expect(router.state.location.pathname).toBe('/settings/brands/brand_a');
    fireEvent.click(screen.getByRole('link', { name: 'All brands' }));
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Leave' }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/settings/brands'));
  });

  it.each([
    ['an editor', { role: 'editor' }, 'Only owners and admins can change these settings.'],
    [
      'an archived brand',
      { brand: { archivedAt: '2026-10-20T08:00:00.000Z' } },
      'This brand is archived. Restore it to change its style.',
    ],
    ['an unknown brand', { brand: { id: 'brand_b' } }, "This brand doesn't exist."],
  ])('shows no form for %s', async (_name, setup, note) => {
    mountStyle(setup);
    expect(await screen.findByText(note)).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Save style' })).toBeNull();
  });
});
