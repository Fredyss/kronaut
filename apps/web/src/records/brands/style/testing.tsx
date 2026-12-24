import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { fireEvent, render, screen } from '@testing-library/react';
import { App, createApp } from '../../../app.tsx';
import type { BrandStyle, Catalogue, Logo } from './styles.ts';

export const LOGO: Logo = {
  id: 'brand_logo_a',
  width: 400,
  height: 100,
  url: 'https://media.kronaut.test/logo?exp=1&sig=x',
};

export const CATALOGUE: Catalogue = {
  layouts: [
    {
      id: 'headline',
      photo: 'optional',
      texts: [
        { id: 'headline', required: true, maxLength: 120 },
        { id: 'text', required: false, maxLength: 180 },
      ],
    },
    {
      id: 'photo',
      photo: 'required',
      texts: [{ id: 'headline', required: true, maxLength: 90 }],
    },
  ],
  formats: [
    { id: 'square', width: 1080, height: 1080 },
    { id: 'portrait', width: 1080, height: 1350 },
  ],
  headingFonts: [
    { id: 'geist', name: 'Geist' },
    { id: 'syne', name: 'Syne' },
  ],
  textFonts: [{ id: 'inter', name: 'Inter' }],
};

export const STYLE: BrandStyle = {
  brandId: 'brand_a',
  version: 3,
  updatedAt: '2026-10-20T08:00:00.000Z',
  colours: { main: '#1F3D2B', accent: '#E4502E', light: '#F4EFE6', dark: '#111111' },
  headingFont: 'syne',
  textFont: 'inter',
  logos: { onLight: LOGO, onDark: null },
  layouts: ['headline', 'photo'],
  backgrounds: ['main', 'light', 'dark'],
  tone: { description: 'Short.', use: ['warm', 'slow'], avoid: ['cheap'], samples: ['A\nB'] },
};

export const PICTURE = { dataBase64: 'AAAA', width: 1080, height: 1350 };

// An answer the test gives when it wants to.
export function held() {
  let give: (response: Response) => void = () => undefined;
  const answer = new Promise<Response>((resolve) => {
    give = resolve;
  });
  return { answer: () => answer, give };
}

export function refusal(status: number, code: string, detail?: object): Response {
  const details = detail === undefined ? {} : { details: [detail] };
  return Response.json({ error: { code, message: '', ...details } }, { status });
}

const WS = '/v1/workspaces/ws_1';
const BRAND = { id: 'brand_a', name: 'Acme', slug: 'acme', archivedAt: null, channelCount: 0 };

interface Setup {
  readonly role?: string;
  readonly style?: typeof STYLE | null;
  readonly brand?: object;
  readonly answers?: Readonly<Record<string, () => Response | Promise<Response>>>;
}

export function mountStyle({
  role = 'owner',
  style = STYLE,
  brand = {},
  answers = {},
}: Setup = {}) {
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
  const writes: Readonly<Record<string, () => Response | Promise<Response>>> = {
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
  return { bodies, router, queryClient, change: (next: typeof STYLE) => (stored = next) };
}

export const save = () => screen.findByRole('button', { name: 'Save style' });
export const text = (name: string) => screen.findByRole('textbox', { name });

export async function pickLogo(file: File) {
  const input = await screen.findByLabelText('For light backgrounds', { selector: 'input' });
  fireEvent.change(input, { target: { files: [file] } });
}
