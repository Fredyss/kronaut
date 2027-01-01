// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type Call,
  COLD,
  channel,
  jpeg,
  MEDIA_ASSET,
  mount,
  pickFiles,
  post,
  warmUp,
} from '../testing.tsx';

vi.mock('../content/editor.tsx', async () => ({
  default: (await import('../testing.tsx')).MockEditor,
}));

vi.mock('../../../base/api/retry.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../base/api/retry.ts')>()),
  sleep: () => Promise.resolve(),
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const MANY = Array.from({ length: 9 }, (_, index) => `media_01jbcdefghjkmnpqrstvwxyz${index + 10}`);
const GOOD = 'media_01jbcdefghjkmnpqrstvwxyz01';
const OLD = 'media_01jbcdefghjkmnpqrstvwxyz02';
const NEW = 'media_01jbcdefghjkmnpqrstvwxyz03';
const MEDIA = '/v1/workspaces/ws_1/media';
const POST_ID = 'post_01jbcdefghjkmnpqrstvwxyz01';
const POST_PATH = `/v1/workspaces/ws_1/posts/${POST_ID}`;

const CHANNELS = [
  channel('acct_bs', 'bluesky', 'Ada on Bluesky'),
  channel('acct_ma', 'mastodon', 'Ada on Mastodon'),
  channel('acct_li', 'linkedin', 'Ada on LinkedIn'),
  channel('acct_th', 'threads', 'Ada on Threads'),
];

const IMAGE = { ...MEDIA_ASSET, durationMs: null, frameRate: null, playUrl: null, altText: null };
const THUMB = 'https://media.example.test/good.jpg';
const STORED: Readonly<Record<string, object>> = {
  [GOOD]: { ...IMAGE, id: GOOD, previewUrl: THUMB },
  [OLD]: { ...IMAGE, id: OLD, previewUrl: null, original: 'damaged' },
};
const NINE_MORE = Object.fromEntries(MANY.map((id) => [id, { ...IMAGE, id, previewUrl: THUMB }]));
const DAMAGED_VIDEO = {
  ...IMAGE,
  ...{ id: OLD, kind: 'video', mime: 'video/mp4', width: 1080, height: 1920 },
  ...{ durationMs: 12_000, frameRate: 30, original: 'damaged', previewUrl: THUMB },
  ...{ rejectedReason: null, duplicateOf: null },
};

function item(text: string, mediaIds: readonly string[]) {
  return {
    position: 0,
    role: 'main',
    doc: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
    media: mediaIds.map((mediaId, position) => ({ mediaId, altText: `Alt ${position}`, position })),
  };
}

function draft(mediaIds: readonly string[], publishType: 'post' | 'video') {
  const few = publishType === 'post' && mediaIds.length <= 4;
  const channels = few ? CHANNELS.slice(0, 2) : CHANNELS.slice(2);
  return {
    ...post('draft', 'draft'),
    id: POST_ID,
    seriesId: null,
    items: [item('Hello', mediaIds)],
    variants: [{ items: [item('Custom', mediaIds)] }],
    destinations: channels.map((c, index) => ({
      ...post('draft', 'draft').destinations[index],
      accountId: c.id,
      provider: c.provider,
      publishType,
      variant: index === 0 ? null : 0,
    })),
  };
}

const IMAGES = draft([OLD, GOOD], 'post');
const VIDEO = draft([OLD], 'video');

interface Server {
  readonly opened: object;
  readonly stored?: Readonly<Record<string, object>>;
  readonly uploaded?: object;
  readonly refused?: number;
}

function server({ opened, stored = STORED, uploaded = IMAGE, refused = 0 }: Server) {
  return (call: Call, count: number): Response | undefined => {
    if (call.path.endsWith('/channels')) return Response.json({ items: CHANNELS });
    if (call.path === MEDIA && count <= refused) {
      return Response.json({ error: { code: 'unprocessable', message: '' } }, { status: 422 });
    }
    if (call.path === MEDIA) return Response.json(uploaded, { status: 201 });
    const asset = stored[call.path.slice(MEDIA.length + 1)];
    if (asset !== undefined && call.path.startsWith(MEDIA)) return Response.json(asset);
    if (call.path === `${POST_PATH}/schedule`) {
      const details = [{ path: 'destinations.0.items.0.media.0', code: 'media_damaged' }];
      const error = { code: 'preflight_failed', message: '', details };
      return Response.json({ error }, { status: 422 });
    }
    return call.path === POST_PATH ? Response.json(opened) : undefined;
  };
}

// Only the first read of the file is answered at once. The later ones, after a refusal, wait for the test.
function slowServer(options: Server) {
  const serve = server(options);
  const answers: (() => void)[] = [];
  const override = (call: Call, count: number) => {
    const response = serve(call, count);
    if (response === undefined || count === 1 || call.path !== `${MEDIA}/${OLD}`) return response;
    return new Promise<Response>((resolve) => {
      answers.push(() => resolve(response));
    });
  };
  return { override, answers };
}

const IMAGE_NOTE = /^The stored file of this image is damaged or missing\./;
const VIDEO_NOTE = /^The stored file of this video is damaged or missing\./;
const REPLACED = /^This file takes the place of the damaged one in the whole post\./;
const BEHIND = /^This change doesn't reach/;

async function openImage(options: Partial<Server> = {}) {
  const mounted = mount(server({ opened: IMAGES, ...options }), `/compose?post=${POST_ID}`);
  await screen.findByText(IMAGE_NOTE, {}, COLD);
  return mounted;
}

function addAgain(file: File): void {
  const button = screen.getByRole('button', { name: 'Add the image again' });
  const input = button.parentElement?.querySelector<HTMLInputElement>('input[type=file]');
  if (!input) throw new Error('no file input');
  Object.defineProperty(input, 'files', { value: [file], configurable: true });
  fireEvent.change(input);
}

async function saved(mutations: () => readonly Call[]): Promise<unknown> {
  fireEvent.click(await screen.findByRole('button', { name: 'Save draft' }));
  await waitFor(() => expect(mutations().some((call) => call.method === 'PATCH')).toBe(true));
  return mutations().find((call) => call.method === 'PATCH')?.body;
}

warmUp(openImage);

describe('an image whose stored file is damaged', () => {
  it('is open at first, is marked on its tile and can stay in a saved draft', async () => {
    const { mutations } = await openImage();
    const name = /^Details of image 1.*File damaged or missing/;
    expect(screen.getByRole('button', { name }).getAttribute('aria-expanded')).toBe('true');
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'New text' } });
    expect(await saved(mutations)).toMatchObject({
      items: [{ media: [{ mediaId: OLD }, { mediaId: GOOD }] }],
    });
  });

  it('gives its place and description to the file that is added again, in the whole post', async () => {
    const { mutations } = await openImage({ uploaded: { ...IMAGE, id: NEW } });
    addAgain(jpeg('cat.jpg'));
    await waitFor(() => expect(screen.queryByText(IMAGE_NOTE)).toBeNull());
    expect(screen.getByLabelText('Alt text for image 1')).toMatchObject({ value: 'Alt 0' });
    const media = [
      { mediaId: NEW, altText: 'Alt 0' },
      { mediaId: GOOD, altText: 'Alt 1' },
    ];
    expect(await saved(mutations)).toMatchObject({
      items: [{ media }],
      variants: [{ items: [{ media }] }],
    });
    expect(mutations().filter((call) => call.path === MEDIA)).toHaveLength(1);
  });

  it('says that the file takes its place and keeps the focus there, also in a full post', async () => {
    await openImage({ opened: draft([OLD, ...MANY], 'post'), stored: { ...STORED, ...NINE_MORE } });
    expect(document.querySelector('input[type=file]')).toHaveProperty('disabled', true);
    addAgain(jpeg('cat.jpg'));
    expect(screen.getByText(REPLACED).getAttribute('role')).toBe('status');
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Add the image again' }),
    );
  });

  it('gives the focus to the file picker when it is removed from a full post', async () => {
    await openImage({ opened: draft([OLD, ...MANY], 'post'), stored: { ...STORED, ...NINE_MORE } });
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(document.activeElement).toBe(document.querySelector('input[type=file]'));
  });

  it('is open next when another damaged one is removed', async () => {
    const next = { ...IMAGE, id: NEW, previewUrl: null, original: 'damaged' };
    await openImage({
      opened: draft([OLD, NEW, GOOD], 'post'),
      stored: { ...STORED, [NEW]: next },
    });
    const remove = screen.getByRole('button', { name: 'Remove' });
    act(() => remove.focus());
    fireEvent.click(remove);
    expect(screen.getByText(IMAGE_NOTE)).toBeDefined();
    expect(screen.getByLabelText('Alt text for image 1')).toMatchObject({ value: 'Alt 1' });
  });

  it('leaves no version of the post behind when it is added again', async () => {
    await openImage();
    addAgain(jpeg('cat.jpg'));
    await screen.findByText(REPLACED);
    expect(screen.queryByText(BEHIND)).toBeNull();
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'New text' } });
    expect(screen.getByText(BEHIND).textContent).toContain('Ada on Mastodon');
  });

  it('can be added once more when the upload of the file that took its place is refused', async () => {
    const { mutations } = await openImage({ uploaded: { ...IMAGE, id: NEW }, refused: 1 });
    addAgain(jpeg('broken.jpg'));
    fireEvent.click(await screen.findByRole('button', { name: 'Save draft' }));
    await screen.findByText("Image 1 couldn't be uploaded.");
    addAgain(jpeg('cat.jpg'));
    expect(screen.getByLabelText('Alt text for image 1')).toMatchObject({ value: 'Alt 0' });
    expect(await saved(mutations)).toMatchObject({
      items: [{ media: [{ mediaId: NEW, altText: 'Alt 0' }, { mediaId: GOOD }] }],
    });
    const uploads = mutations().filter((call) => call.path === MEDIA);
    expect(uploads.map(({ body }) => (body as { filename: string }).filename)).toEqual([
      'broken.jpg',
      'cat.jpg',
    ]);
  });

  it('hands its AI label to the file that takes its place', async () => {
    const marked = { ...STORED[OLD], aiGenerated: true };
    const stored = { ...STORED, [OLD]: marked };
    const { mutations } = await openImage({ stored, uploaded: { ...IMAGE, id: NEW } });
    addAgain(jpeg('cat.jpg'));
    await saved(mutations);
    expect(mutations().find((call) => call.path === MEDIA)?.body).toMatchObject({
      aiGenerated: true,
    });
  });

  it('stops the save when the file that is added is already another image of the post', async () => {
    const uploaded = { ...IMAGE, id: GOOD };
    const { mutations } = await openImage({ uploaded });
    addAgain(jpeg('good.jpg'));
    fireEvent.click(await screen.findByRole('button', { name: 'Save draft' }));
    const said = await screen.findByText(/^Image 2 is the same file as image 1\./);
    expect(said.parentElement?.textContent).toBe(said.textContent);
    expect(mutations().map((call) => call.path)).toEqual([MEDIA]);
    uploaded.id = NEW;
    addAgain(jpeg('cat.jpg'));
    expect(await saved(mutations)).toMatchObject({
      items: [{ media: [{ mediaId: NEW }, { mediaId: GOOD }] }],
    });
  });

  it('stays when the file that is added has the wrong type', async () => {
    await openImage();
    addAgain(new File(['x'], 'notes.txt', { type: 'text/plain' }));
    expect((await screen.findByRole('alert')).textContent).toContain('notes.txt');
    expect(screen.getByText(IMAGE_NOTE)).toBeDefined();
  });

  it('is asked for again with a button that opens a file picker', async () => {
    await openImage();
    const opened = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: 'Add the image again' }));
    expect(opened).toHaveBeenCalledTimes(1);
  });
});

describe('a video whose stored file is damaged', () => {
  const open = async () => {
    const stored = { [OLD]: DAMAGED_VIDEO };
    const mounted = mount(server({ opened: VIDEO, stored }), `/compose?post=${POST_ID}`);
    await screen.findByText(VIDEO_NOTE, {}, COLD);
    return mounted;
  };

  it('is judged by the server, which reads the file again', async () => {
    const { mutations } = await open();
    fireEvent.click(screen.getByRole('radio', { name: 'Publish now' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Publish now' }));
    await screen.findByText(/The stored file of an image or video is damaged or missing\. Add/);
    expect(mutations().some((call) => call.path === `${POST_PATH}/schedule`)).toBe(true);
  });

  it('can be replaced by another one, which leaves no version of the post behind', async () => {
    const { mutations } = await open();
    pickFiles([new File([new Uint8Array(6)], 'clip.mp4', { type: 'video/mp4' })]);
    await waitFor(() => expect(screen.queryByText(VIDEO_NOTE)).toBeNull());
    expect(mutations().map((call) => call.path)).toContain(`${MEDIA}/uploads`);
    expect(screen.queryByText(BEHIND)).toBeNull();
    expect(document.activeElement).toBe(document.querySelector('input[type=file]'));
  });
});

describe('a cover whose stored file is damaged', () => {
  const COVER_NOTE = /^The stored file of this cover is damaged or missing\./;
  const COVER_REPLACED = /^This image takes the place of the damaged cover in the whole post\./;
  const withCover = (text: string) => {
    const main = item(text, [GOOD]);
    return { ...main, media: main.media.map((media) => ({ ...media, cover: { mediaId: OLD } })) };
  };
  const open = async (options: Partial<Server> = {}) => {
    const opened = {
      ...draft([GOOD], 'video'),
      items: [withCover('Hello')],
      variants: [{ items: [withCover('Custom')] }],
    };
    const stored = { ...STORED, [GOOD]: { ...DAMAGED_VIDEO, id: GOOD, original: 'stored' } };
    const mounted = mount(server({ opened, stored, ...options }), `/compose?post=${POST_ID}`);
    await screen.findByText(COVER_NOTE, {}, COLD);
    return mounted;
  };
  const upload = (file: File) =>
    fireEvent.change(screen.getByLabelText('Upload an image', { selector: 'input' }), {
      target: { files: [file] },
    });
  const saves = (mediaId: string) => {
    const items = [{ media: [{ mediaId: GOOD, cover: { mediaId } }] }];
    return { items, variants: [{ items }] };
  };

  it('is put back in the whole post and leaves no version behind', async () => {
    const { mutations } = await open({ uploaded: { ...IMAGE, id: NEW } });
    addAgain(jpeg('harbour.jpg'));
    expect(screen.getByText(COVER_REPLACED).getAttribute('role')).toBe('status');
    expect(screen.queryByText(COVER_NOTE)).toBeNull();
    expect(screen.queryByText(BEHIND)).toBeNull();
    expect(await saved(mutations)).toMatchObject(saves(NEW));
    expect(mutations().filter((call) => call.path === MEDIA)).toHaveLength(1);
  });

  it('can be put back once more when the upload is refused', async () => {
    const { mutations } = await open({ uploaded: { ...IMAGE, id: NEW }, refused: 1 });
    addAgain(jpeg('broken.jpg'));
    fireEvent.click(await screen.findByRole('button', { name: 'Save draft' }));
    await screen.findByText("The cover couldn't be uploaded.");
    addAgain(jpeg('harbour.jpg'));
    expect(await saved(mutations)).toMatchObject(saves(NEW));
    const uploads = mutations().filter((call) => call.path === MEDIA);
    expect(uploads.map(({ body }) => (body as { filename: string }).filename)).toEqual([
      'broken.jpg',
      'harbour.jpg',
    ]);
  });

  it('stays when the file that is added has the wrong type', async () => {
    await open();
    addAgain(new File(['x'], 'notes.txt', { type: 'text/plain' }));
    expect((await screen.findByRole('alert')).textContent).toContain('notes.txt');
    expect(screen.getByText(COVER_NOTE)).toBeDefined();
  });

  it('keeps another cover that is chosen for the shared text out of the other versions', async () => {
    const { mutations } = await open({ uploaded: { ...IMAGE, id: NEW } });
    addAgain(jpeg('harbour.jpg'));
    upload(jpeg('other.jpg'));
    expect(screen.queryByText(COVER_REPLACED)).toBeNull();
    expect(screen.getByText(BEHIND).textContent).toContain('Ada on Threads');
    await saved(mutations);
    const uploads = mutations().filter((call) => call.path === MEDIA);
    expect(uploads.map(({ body }) => (body as { filename: string }).filename)).toEqual([
      'other.jpg',
      'harbour.jpg',
    ]);
  });
});

describe('the notes in the open form after the server refused the post', () => {
  const NOTE = /File damaged or missing/;
  const tile = (position: number) =>
    screen.getByRole('button', { name: new RegExp(`^Details of image ${position}`) });
  const refuse = async () => {
    fireEvent.click(screen.getByRole('radio', { name: 'Publish now' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Publish now' }));
    await screen.findByRole('alert');
  };

  it('follow the files of the images, and what was typed stays', async () => {
    const files: Record<string, object> = { ...STORED };
    await openImage({ stored: files });
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'New text' } });
    fireEvent.change(screen.getByLabelText('Alt text for image 1'), { target: { value: 'Mine' } });
    files[OLD] = { ...IMAGE, id: OLD, previewUrl: THUMB };
    files[GOOD] = { ...IMAGE, id: GOOD, previewUrl: null, original: 'damaged' };
    await refuse();
    await waitFor(() => expect(tile(2).textContent).toMatch(NOTE));
    expect(tile(1).textContent).not.toMatch(NOTE);
    expect(tile(1).querySelector('img')?.src).toBe(THUMB);
    expect(screen.getByText(IMAGE_NOTE)).toBeDefined();
    expect(screen.getByLabelText('Text')).toMatchObject({ value: 'New text' });
    fireEvent.click(tile(1));
    expect(screen.getByLabelText('Alt text for image 1')).toMatchObject({ value: 'Mine' });
    expect(screen.queryByRole('button', { name: 'Add the image again' })).toBeNull();
  });

  it('leave the details open that somebody writes in, until that person opens others', async () => {
    const good = { ...IMAGE, id: OLD, previewUrl: THUMB };
    const files: Record<string, object> = { ...STORED, [OLD]: good };
    const { override, answers } = slowServer({ opened: IMAGES, stored: files });
    mount(override, `/compose?post=${POST_ID}`);
    await screen.findByLabelText('Alt text for image 2', {}, COLD);
    files[OLD] = { ...good, previewUrl: null, original: 'damaged' };
    await refuse();
    const alt = screen.getByLabelText('Alt text for image 2');
    act(() => alt.focus());
    await waitFor(() => expect(answers).toHaveLength(1));
    answers[0]?.();
    await waitFor(() => expect(tile(1).textContent).toMatch(NOTE));
    expect(document.activeElement).toBe(alt);
    fireEvent.change(alt, { target: { value: 'Mine' } });
    act(() => alt.blur());
    expect(screen.getByLabelText('Alt text for image 2')).toMatchObject({ value: 'Mine' });
    fireEvent.click(tile(1));
    expect(screen.getByText(IMAGE_NOTE)).toBeDefined();
  });

  it('open the damaged image when somebody wrote in the details of another one before', async () => {
    const good = { ...IMAGE, id: OLD, previewUrl: THUMB };
    const files: Record<string, object> = { ...STORED, [OLD]: good };
    mount(server({ opened: IMAGES, stored: files }), `/compose?post=${POST_ID}`);
    const alt = await screen.findByLabelText('Alt text for image 2', {}, COLD);
    act(() => alt.focus());
    act(() => alt.blur());
    files[OLD] = { ...good, previewUrl: null, original: 'damaged' };
    await refuse();
    expect(await screen.findByText(IMAGE_NOTE)).toBeDefined();
    expect(tile(1).getAttribute('aria-expanded')).toBe('true');
  });

  it('come from the read after the last refusal, not from one that still runs', async () => {
    const files: Record<string, object> = { ...STORED, [OLD]: { ...IMAGE, id: OLD } };
    const { override, answers } = slowServer({ opened: IMAGES, stored: files });
    mount(override, `/compose?post=${POST_ID}`);
    await screen.findByLabelText('Alt text for image 2', {}, COLD);
    await refuse();
    await waitFor(() => expect(answers).toHaveLength(1));
    files[OLD] = { ...IMAGE, id: OLD, original: 'damaged' };
    fireEvent.click(screen.getByRole('button', { name: 'Publish now' }));
    await waitFor(() => expect(answers).toHaveLength(2));
    for (const answer of answers) answer();
    await waitFor(() => expect(tile(1).textContent).toMatch(NOTE));
  });

  it.each([
    ['comes for one that is damaged now', 'stored', 'damaged'],
    ['goes from one that is good again', 'damaged', 'stored'],
  ])('%s, also at a video', async (_, before, after) => {
    const files = { [OLD]: { ...DAMAGED_VIDEO, original: before } };
    mount(server({ opened: VIDEO, stored: files }), `/compose?post=${POST_ID}`);
    const alt = await screen.findByLabelText('Alt text for the video', {}, COLD);
    fireEvent.change(alt, { target: { value: 'Mine' } });
    expect(screen.queryAllByText(VIDEO_NOTE)).toHaveLength(before === 'damaged' ? 1 : 0);
    files[OLD] = { ...DAMAGED_VIDEO, original: after };
    await refuse();
    await waitFor(() =>
      expect(screen.queryAllByText(VIDEO_NOTE)).toHaveLength(after === 'damaged' ? 1 : 0),
    );
    expect(alt).toMatchObject({ value: 'Mine' });
  });
});
