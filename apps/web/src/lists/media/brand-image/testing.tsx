import { createApiClient } from '@kronaut/sdk';
import { createMemoryHistory } from '@tanstack/react-router';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { App, createApp } from '../../../app.tsx';
import { CATALOGUE, PICTURE, refusal, STYLE } from '../../../records/brands/style/testing.tsx';

const WS = '/v1/workspaces/ws_1';
export const BRAND = {
  id: 'brand_a',
  name: 'Acme',
  slug: 'acme',
  archivedAt: null,
  channelCount: 0,
};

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
    original: 'stored',
    kept: false,
    clearsOn: null,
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

export const PHOTO = asset('media_photo', 'A lamp');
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
  readonly gets?: Readonly<Record<string, () => Response | Promise<Response> | null>>;
  readonly styles?: () => readonly unknown[];
  readonly brands?: readonly unknown[];
  readonly answers?: Readonly<Record<string, () => Response | Promise<Response>>>;
}

export function mountMedia({
  role = 'editor',
  styles = () => [STYLE],
  brands = [BRAND],
  gets = {},
  answers = {},
}: Setup = {}) {
  const sent: { route: string; body: unknown }[] = [];
  const items = [PHOTO, MADE];
  const me = {
    user: { id: 'usr_1', displayName: 'Ada', email: null, locale: 'en' },
    workspaces: [{ id: 'ws_1', name: 'Studio', role, canApprove: true }],
  };
  const reads: Readonly<Record<string, () => unknown>> = {
    '/v1/me': () => me,
    '/brands': () => ({ items: brands }),
    '/brand-styles': () => ({ items: styles(), catalogue: CATALOGUE }),
    '/media': () => ({ items, nextCursor: null }),
    '/brand-images/media_made': () => NOTE,
    '/media/media_made/usage': () => ({ items: [] }),
    '/media/media_new/usage': () => ({ items: [] }),
  };
  const read = (path: string) => {
    const given = gets[path]?.() ?? null;
    if (given !== null) return given;
    const answer = reads[path];
    return answer === undefined ? refusal(404, 'not_found') : Response.json(answer());
  };
  const client = createApiClient({
    baseUrl: 'http://kronaut.test',
    fetch: async (input) => {
      const request = input as Request;
      const path = new URL(request.url).pathname.replace(WS, '');
      if (request.method === 'GET') {
        return read(path);
      }
      const body = await request.text();
      sent.push({ route: path, body: body === '' ? null : JSON.parse(body) });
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

export async function open() {
  fireEvent.click(await screen.findByRole('button', { name: 'Make a brand image' }));
  return within(await screen.findByRole('dialog', { name: 'Make a brand image' }));
}

export async function type(dialog: Awaited<ReturnType<typeof open>>, name: string, value: string) {
  fireEvent.change(await dialog.findByRole('textbox', { name }), { target: { value } });
}
