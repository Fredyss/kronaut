// @vitest-environment happy-dom
import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App, createApp } from '../../../app.tsx';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { CATALOGUE, LOGO, PICTURE, refusal, STYLE } from './testing.ts';

afterEach(cleanup);

const WS = '/v1/workspaces/ws_1';
const BRAND = { id: 'brand_a', name: 'Acme', slug: 'acme', archivedAt: null, channelCount: 0 };

interface Setup {
  readonly role?: string;
  readonly style?: typeof STYLE | null;
  readonly brand?: object;
  readonly answers?: Readonly<Record<string, () => Response>>;
}

function mount({ role = 'owner', style = STYLE, brand = {}, answers = {} }: Setup = {}) {
  const sent: { route: string; body: unknown }[] = [];
  let stored = style;
  const me = {
    user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
    workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
  };
  const styles = () => ({ items: stored === null ? [] : [stored], catalogue: CATALOGUE });
  const reads: Readonly<Record<string, () => unknown>> = {
    '/v1/me': () => me,
    '/brands': () => ({ items: [{ ...BRAND, ...brand }] }),
    '/brand-styles': styles,
  };
  const writes: Readonly<Record<string, () => Response>> = {
    'POST /brand-images/preview': () => Response.json(PICTURE),
    'POST /brands/brand_a/logos': () => Response.json(LOGO, { status: 201 }),
    'PUT /brands/brand_a/style': () => {
      stored = { ...STYLE, version: 4 };
      return Response.json(stored);
    },
    ...answers,
  };
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const path = new URL(request.url).pathname.replace(WS, '');
      const read = request.method === 'GET' ? reads[path] : undefined;
      if (read !== undefined) return Response.json(read());
      const route = `${request.method} ${path}`;
      if (request.method !== 'GET') sent.push({ route, body: await request.json() });
      return writes[route]?.() ?? refusal(404, 'not_found');
    },
  });
  const { router, queryClient } = createApp(
    client,
    createMemoryHistory({ initialEntries: ['/settings/brands/brand_a'] }),
  );
  render(<App router={router} queryClient={queryClient} client={client} />);
  const bodies = (route: string) =>
    sent.filter((request) => request.route === route).map((request) => request.body);
  return { bodies, router, change: (next: typeof STYLE) => (stored = next) };
}

const save = () => screen.findByRole('button', { name: 'Save style' });
const text = (name: string) => screen.findByRole('textbox', { name });

async function pickLogo(file: File) {
  const input = await screen.findByLabelText('For light backgrounds', { selector: 'input' });
  fireEvent.change(input, { target: { files: [file] } });
}

warmUp(async () => {
  mount();
  await screen.findByRole('button', { name: 'Save style' }, COLD);
});

describe('the brand style page', () => {
  it('saves the changed style at the version it was read at', async () => {
    const { bodies } = mount();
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
    const { bodies } = mount();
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

  it('names the colours text can’t be read on, until a colour changes', async () => {
    mount();
    const note = /so images don't use them as a background: Accent\./;
    expect(await screen.findByText(note)).toBeDefined();
    fireEvent.change(await text('Dark'), { target: { value: '#222222' } });
    expect(screen.queryByText(note)).toBeNull();
  });

  it('keeps a changed style from being overwritten, and loads it on request', async () => {
    const other = { ...STYLE, version: 9, headingFont: 'geist' };
    const { bodies, change } = mount({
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
    expect(await text('Main')).toHaveProperty('value', '#1F3D2B');
    expect(screen.getByRole('combobox', { name: 'Headings' })).toHaveProperty('value', 'geist');
  });

  it('refuses a logo that is no PNG or WebP before it is sent', async () => {
    const { bodies } = mount({ style: null });
    await pickLogo(new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' }));
    const place = await screen.findByRole('group', { name: 'For light backgrounds' });
    expect((await within(place).findByRole('alert')).textContent).toBe(
      'A logo has to be a PNG or WebP image.',
    );
    expect(bodies('POST /brands/brand_a/logos')).toEqual([]);
  });

  it('says beside the logo why the server refused it', async () => {
    const detail = { path: 'body.dataBase64', code: 'logo_empty' };
    mount({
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
    const { bodies } = mount({ style: null });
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
    const { router } = mount();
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
    mount(setup);
    expect(await screen.findByText(note)).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Save style' })).toBeNull();
  });
});
