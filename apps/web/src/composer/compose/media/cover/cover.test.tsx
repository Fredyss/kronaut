// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type Call, channel, mount, pickFiles, warmComposer } from '../../testing.tsx';

vi.mock('../../content/editor.tsx', async () => ({
  default: (await import('../../testing.tsx')).MockEditor,
}));

vi.mock('../../../../base/api/retry.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../../base/api/retry.ts')>()),
  sleep: () => Promise.resolve(),
}));

afterEach(cleanup);

const VIDEO_ID = 'media_01jbcdefghjkmnpqrstvwxyzvv';
const PICTURE_ID = 'media_01jbcdefghjkmnpqrstvwxyzpp';
const MEDIA = '/v1/workspaces/ws_1/media';

const CHANNELS = [
  channel('acct_ig', 'instagram', 'Ada on Instagram'),
  channel('acct_th', 'threads', 'Ada on Threads'),
];

const VIDEO = {
  id: VIDEO_ID,
  kind: 'video',
  mime: 'video/mp4',
  bytes: 6,
  width: 1080,
  height: 1920,
  durationMs: 12_000,
  frameRate: 30,
  state: 'ready',
  original: 'stored',
  aiGenerated: false,
  rejectedReason: null,
  duplicateOf: null,
  previewUrl: 'https://media.test/clip.jpg',
  playUrl: 'https://media.test/clip.mp4',
};

const PICTURE = {
  id: PICTURE_ID,
  kind: 'image',
  mime: 'image/jpeg',
  bytes: 10,
  state: 'ready',
  original: 'stored',
  aiGenerated: false,
  altText: 'The harbour',
  previewUrl: 'https://media.test/harbour.jpg',
  createdAt: '2026-10-24T08:00:00.000Z',
};

const DAMAGED_NOTE = /^The stored file of this cover is damaged or missing\./;
const MOMENT_PATH = 'body.items.0.media.0.cover.atMs';

type Answers = (call: Call) => Response | undefined;

const FIXED: Readonly<Record<string, readonly [number, unknown]>> = {
  'GET /v1/workspaces/ws_1/channels': [200, { items: CHANNELS }],
  [`POST ${MEDIA}/uploads`]: [
    201,
    { media: VIDEO, partSize: 6, partCount: 1, expiresAt: '2026-10-28T08:00:00Z' },
  ],
  [`PUT ${MEDIA}/${VIDEO_ID}/parts/1`]: [200, { part: 1, bytes: 6 }],
  [`POST ${MEDIA}/${VIDEO_ID}/complete`]: [200, VIDEO],
  [`GET ${MEDIA}/${VIDEO_ID}`]: [200, VIDEO],
  [`GET ${MEDIA}`]: [200, { items: [PICTURE], nextCursor: null }],
  [`POST ${MEDIA}`]: [201, { ...PICTURE, id: 'media_up' }],
};

function server(answers: Answers) {
  return (call: Call): Response | undefined => {
    const [status, body] = FIXED[`${call.method} ${call.path}`] ?? [];
    return (
      answers(call) ??
      (body === undefined ? undefined : Response.json(body, { status: status ?? 200 }))
    );
  };
}

async function compose(answers: Answers = () => undefined) {
  const mounted = mount(server(answers));
  fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'Watch' } });
  pickFiles([new File([new Uint8Array(6)], 'clip.mp4', { type: 'video/mp4' })]);
  await screen.findByText(/^Ready, 12 sec/);
  fireEvent.click(screen.getByRole('checkbox', { name: /Ada on Instagram/ }));
  fireEvent.click(screen.getByRole('checkbox', { name: /Ada on Threads/ }));
  return mounted;
}

const field = () => within(screen.getByRole('region', { name: 'Cover' }));

function upload(name: string, type: string) {
  const file = new File([new Uint8Array(4)], name, { type });
  fireEvent.change(field().getByLabelText('Upload an image', { selector: 'input' }), {
    target: { files: [file] },
  });
}

async function publishedCover({ mutations, router }: Awaited<ReturnType<typeof compose>>) {
  fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
  await waitFor(() => expect(router.state.location.pathname).toBe('/posts/post_1'));
  const create = mutations().find((call) => call.path === '/v1/workspaces/ws_1/posts');
  const { items = [] } = (create?.body ?? {}) as { items?: { media: { cover?: unknown }[] }[] };
  return items.flatMap(({ media }) => media).map(({ cover }) => cover);
}

function openMoments(seconds: number, videoWidth = 1080) {
  fireEvent.click(field().getByRole('button', { name: 'Choose a moment' }));
  const video = field().getByLabelText('Video for choosing the cover');
  Object.defineProperty(video, 'duration', { value: seconds, configurable: true });
  Object.defineProperty(video, 'videoWidth', { value: videoWidth, configurable: true });
  fireEvent.loadedMetadata(video);
  return video;
}

warmComposer();

describe('the cover of a video in the composer', () => {
  it('is a moment that the person picks, shown before the post is saved', async () => {
    const page = await compose();
    const video = openMoments(12) as HTMLVideoElement;
    fireEvent.change(field().getByRole('slider', { name: 'Moment in the video' }), {
      target: { value: '3400' },
    });
    expect(video.currentTime).toBe(3.4);
    fireEvent.click(field().getByRole('button', { name: 'Use this moment' }));
    expect(field().getByLabelText('Chosen cover').getAttribute('src')).toMatch(/^blob:.*#t=3\.4$/);
    expect(await publishedCover(page)).toEqual([{ atMs: 3400 }]);
  });

  it('never lies after the end that Kronaut measured', async () => {
    const page = await compose();
    openMoments(12.04);
    fireEvent.change(field().getByRole('slider'), { target: { value: '12040' } });
    fireEvent.click(field().getByRole('button', { name: 'Use this moment' }));
    expect(await publishedCover(page)).toEqual([{ atMs: 12_000 }]);
  });

  it("takes the moment from Kronaut's copy when the browser can't play the file", async () => {
    await compose();
    fireEvent.error(openMoments(0));
    const copy = await field().findByLabelText('Video for choosing the cover');
    await waitFor(() => expect(copy.getAttribute('src')).toBe('https://media.test/clip.mp4'));
    fireEvent.error(copy);
    expect(await field().findByText(/can't be played here/)).toBeDefined();
  });

  it.each([
    ['plays only the sound of the file', 12, 0],
    ['reads no length from the file', Number.POSITIVE_INFINITY, 1080],
  ])("takes the moment from Kronaut's copy when the browser %s", async (_name, seconds, width) => {
    await compose();
    openMoments(seconds, width);
    await waitFor(() =>
      expect(field().getByLabelText('Video for choosing the cover').getAttribute('src')).toBe(
        'https://media.test/clip.mp4',
      ),
    );
  });

  it("says that a moment can't be shown once the address of its video is over", async () => {
    await compose();
    openMoments(12);
    fireEvent.click(field().getByRole('button', { name: 'Use this moment' }));
    fireEvent.error(field().getByLabelText('Chosen cover'));
    expect(field().getByText("This picture can't be shown.")).toBeDefined();
  });

  it('is an image that is uploaded with the post, with its AI label', async () => {
    const page = await compose();
    upload('harbour.jpg', 'image/jpeg');
    fireEvent.click(field().getByRole('checkbox', { name: 'The cover is AI-generated' }));
    expect(await publishedCover(page)).toEqual([{ mediaId: 'media_up' }]);
    const sent = page.mutations().find((call) => call.path === MEDIA);
    expect(sent?.body).toMatchObject({ filename: 'harbour.jpg', aiGenerated: true });
  });

  it('is an image from the library', async () => {
    const page = await compose();
    fireEvent.click(field().getByRole('button', { name: 'Choose from the library' }));
    fireEvent.click(await field().findByRole('button', { name: 'The harbour' }));
    expect(field().getByAltText('Chosen cover').getAttribute('src')).toBe(PICTURE.previewUrl);
    expect(await publishedCover(page)).toEqual([{ mediaId: PICTURE_ID }]);
  });

  const DAMAGED = { ...PICTURE, original: 'damaged', previewUrl: null };

  it('can be an image from the library whose file is damaged, and is put back with it', async () => {
    const page = await compose((call) =>
      call.method === 'GET' && call.path === MEDIA
        ? Response.json({ items: [DAMAGED], nextCursor: null })
        : undefined,
    );
    fireEvent.click(field().getByRole('button', { name: 'Choose from the library' }));
    const name = 'The harbour, File damaged or missing';
    fireEvent.click(await field().findByRole('button', { name }));
    expect(field().getByText(DAMAGED_NOTE)).toBeDefined();
    expect(field().getByText('File damaged or missing')).toBeDefined();
    upload('harbour.jpg', 'image/jpeg');
    expect(field().queryByText(DAMAGED_NOTE)).toBeNull();
    expect(await publishedCover(page)).toEqual([{ mediaId: 'media_up' }]);
  });

  it('says that its file is damaged once the server found it', async () => {
    await compose((call) => {
      if (call.path === `${MEDIA}/${PICTURE_ID}`) return Response.json(DAMAGED);
      if (!call.path.endsWith('/schedule')) return undefined;
      const path = 'destinations.0.items.0.media.0.cover';
      const details = [{ path, code: 'media_damaged' }];
      const error = { code: 'preflight_failed', message: '', details };
      return Response.json({ error }, { status: 422 });
    });
    fireEvent.click(field().getByRole('button', { name: 'Choose from the library' }));
    fireEvent.click(await field().findByRole('button', { name: 'The harbour' }));
    fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
    expect(await field().findByText(DAMAGED_NOTE)).toBeDefined();
    expect(screen.getByText(/The stored file of an image or video is damaged/)).toBeDefined();
  });

  it('can be removed again', async () => {
    const page = await compose();
    upload('harbour.jpg', 'image/jpeg');
    fireEvent.click(field().getByRole('button', { name: 'Remove the cover' }));
    expect(await publishedCover(page)).toEqual([undefined]);
  });

  it('names the channels that show it, and shows the part each one keeps', async () => {
    await compose();
    expect(field().getByText('Shown on: Ada on Instagram')).toBeDefined();
    expect(field().getByText('Not shown on: Ada on Threads')).toBeDefined();
    upload('harbour.jpg', 'image/jpeg');
    expect(await screen.findByText('What Instagram shows of it:')).toBeDefined();
    expect(screen.getAllByText("This picture can't be shown.").length).toBeGreaterThan(1);
  });

  it('is flagged when a chosen network refuses its format', async () => {
    await compose();
    upload('harbour.png', 'image/png');
    expect(await screen.findByText(/^Instagram: the cover's image format/)).toBeDefined();
    upload('notes.txt', 'text/plain');
    expect(field().getByRole('alert').textContent).toMatch(/^notes\.txt: only JPEG/);
  });

  it('says nothing about a refused file beside another video', async () => {
    await compose();
    upload('notes.txt', 'text/plain');
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    pickFiles([new File([new Uint8Array(6)], 'other.mp4', { type: 'video/mp4' })]);
    await screen.findByText(/^Ready, 12 sec/);
    expect(field().queryByRole('alert')).toBeNull();
  });

  it('gives the keyboard back to the button that opened a panel', async () => {
    await compose();
    const button = (name: string) => field().getByRole('button', { name });
    const close = () => fireEvent.click(field().getByRole('button', { name: 'Close' }));
    openMoments(12);
    fireEvent.click(button('Use this moment'));
    expect(document.activeElement).toBe(button('Choose a moment'));
    openMoments(12);
    close();
    expect(document.activeElement).toBe(button('Choose a moment'));
    fireEvent.click(button('Choose from the library'));
    close();
    expect(document.activeElement).toBe(button('Choose from the library'));
    fireEvent.click(button('Choose from the library'));
    fireEvent.click(await field().findByRole('button', { name: 'The harbour' }));
    expect(document.activeElement).toBe(button('Choose from the library'));
    fireEvent.click(button('Remove the cover'));
    expect(document.activeElement).toBe(button('Choose a moment'));
  });

  it('waits when the server is taking a picture out of another video', async () => {
    let tries = 0;
    const page = await compose((call) => {
      if (call.method !== 'POST' || call.path !== '/v1/workspaces/ws_1/posts') return undefined;
      tries += 1;
      if (tries > 1) return undefined;
      return Response.json({ error: { code: 'unavailable', message: '' } }, { status: 503 });
    });
    openMoments(12);
    fireEvent.click(field().getByRole('button', { name: 'Use this moment' }));
    expect(await publishedCover(page)).toEqual([{ atMs: 0 }]);
    expect(tries).toBe(2);
  });

  it.each([
    [
      'was refused',
      422,
      { code: 'unprocessable', details: [{ path: MOMENT_PATH, code: 'moment_too_slow' }] },
      /Taking the cover out of the video took too long/,
    ],
    [
      'found no room on the disk',
      422,
      { code: 'unprocessable', details: [{ path: MOMENT_PATH, code: 'moment_no_room' }] },
      /The server's disk is too full to take the cover out of the video/,
    ],
    ['had no turn for too long', 503, { code: 'unavailable' }, /./],
  ])(
    'can be removed after taking its moment %s, and the post is saved without it',
    async (_name, status, error, text) => {
      const page = await compose((call) => {
        const asked = JSON.stringify(call.body ?? null).includes('atMs');
        if (call.method !== 'POST' || !call.path.endsWith('/posts') || !asked) return undefined;
        const headers = { 'Retry-After': '20' };
        return Response.json({ error: { message: '', ...error } }, { status, headers });
      });
      openMoments(12);
      fireEvent.click(field().getByRole('button', { name: 'Use this moment' }));
      fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
      expect((await screen.findByRole('alert')).textContent).toMatch(text);
      const creates = () =>
        page.mutations().filter((call) => call.path === '/v1/workspaces/ws_1/posts');
      const before = creates().length;
      fireEvent.click(field().getByRole('button', { name: 'Remove the cover' }));
      fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
      await waitFor(() => expect(page.router.state.location.pathname).toBe('/posts/post_1'));
      const after = creates().slice(before);
      expect(after.map(({ body }) => JSON.stringify(body).includes('atMs'))).toEqual([false]);
    },
  );

  const goneOnMoment = (original: string) => {
    let gone = false;
    return (call: Call): Response | undefined => {
      if (call.path === `${MEDIA}/${VIDEO_ID}` && gone) {
        return Response.json({ ...VIDEO, original });
      }
      if (!JSON.stringify(call.body ?? null).includes('atMs')) return undefined;
      gone = true;
      const details = [{ path: MOMENT_PATH, code: `media_${original}` }];
      const error = { code: 'unprocessable', message: '', details };
      return Response.json({ error }, { status: 422 });
    };
  };

  it.each([
    ['damaged', /^The stored file of this video is damaged or missing/],
    ['cleared', /^The file of this video was deleted after publishing/],
  ])('stops the draft while it is a moment of a video that is %s', async (original, note) => {
    const page = await compose(goneOnMoment(original));
    openMoments(12);
    fireEvent.click(field().getByRole('button', { name: 'Use this moment' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Keep as draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    expect((await screen.findByText(note)).textContent).toContain('remove that cover');
    expect(screen.getByText(/^The cover can't be taken out of the video/)).toBeDefined();
    fireEvent.click(field().getByRole('button', { name: 'Remove the cover' }));
    expect(screen.getByText(note).textContent).toContain('You can save the draft as it is.');
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(page.router.state.location.pathname).toBe('/posts/post_1'));
  });

  it("is named beside the video while a channel's own version still has the moment", async () => {
    await compose(goneOnMoment('damaged'));
    openMoments(12);
    fireEvent.click(field().getByRole('button', { name: 'Use this moment' }));
    fireEvent.click(screen.getByRole('tab', { name: /Ada on Instagram/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Customize for Ada on Instagram' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Keep as draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    const note = await screen.findByText(/^The stored file of this video is damaged/);
    fireEvent.click(field().getByRole('button', { name: 'Remove the cover' }));
    expect(note.textContent).toContain('remove that cover from every version');
  });

  it('is no matter in the version of a channel that the post no longer goes to', async () => {
    const page = await compose(goneOnMoment('damaged'));
    openMoments(12);
    fireEvent.click(field().getByRole('button', { name: 'Use this moment' }));
    fireEvent.click(screen.getByRole('tab', { name: /Ada on Instagram/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Customize for Ada on Instagram' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Keep as draft' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    const text = /^The stored file of this video is damaged/;
    expect((await screen.findByText(text)).textContent).toContain('remove that cover');
    fireEvent.click(screen.getByRole('checkbox', { name: /Ada on Instagram/ }));
    fireEvent.click(field().getByRole('button', { name: 'Remove the cover' }));
    expect(screen.getByText(text).textContent).toContain('You can save the draft as it is.');
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(page.router.state.location.pathname).toBe('/posts/post_1'));
  });

  it('sends the first draft again when it may be saved, even if there was no turn since', async () => {
    const answers = [
      () => Response.error(),
      () => {
        const error = { code: 'unavailable', message: '' };
        return Response.json({ error }, { status: 503, headers: { 'Retry-After': '30' } });
      },
    ];
    const page = await compose((call) =>
      call.method === 'POST' && call.path === '/v1/workspaces/ws_1/posts'
        ? answers.shift()?.()
        : undefined,
    );
    const publish = () => fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
    const creates = () =>
      page.mutations().filter((call) => call.path === '/v1/workspaces/ws_1/posts');
    openMoments(12);
    fireEvent.click(field().getByRole('button', { name: 'Use this moment' }));
    for (const count of [1, 2]) {
      publish();
      await waitFor(() => expect(creates()).toHaveLength(count));
      await screen.findByRole('alert');
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Publish now' })).toHaveProperty(
          'disabled',
          false,
        ),
      );
    }
    fireEvent.click(field().getByRole('button', { name: 'Remove the cover' }));
    publish();
    await waitFor(() => expect(page.router.state.location.pathname).toBe('/posts/post_1'));
    expect(creates()).toHaveLength(3);
    expect(creates()[2]?.body).toEqual(creates()[0]?.body);
  });

  it('is named when its upload fails', async () => {
    await compose((call) =>
      call.path === MEDIA && call.method === 'POST'
        ? Response.json({ error: { code: 'unsupported', message: '' } }, { status: 415 })
        : undefined,
    );
    upload('harbour.jpg', 'image/jpeg');
    fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
    expect(await screen.findByText("The cover couldn't be uploaded.")).toBeDefined();
  });

  it('asks for its AI label when the library already has it', async () => {
    await compose((call) =>
      call.path === MEDIA && call.method === 'POST'
        ? Response.json({ ...PICTURE, aiGenerated: true }, { status: 201 })
        : undefined,
    );
    upload('harbour.jpg', 'image/jpeg');
    fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
    expect(await screen.findByText(/^The cover is already marked as AI-generated/)).toBeDefined();
  });
});
