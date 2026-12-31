// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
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

const OLD = 'media_01jbcdefghjkmnpqrstvwxyz01';
const NEW = 'media_01jbcdefghjkmnpqrstvwxyz02';
const MEDIA = '/v1/workspaces/ws_1/media';
const POST_ID = 'post_01jbcdefghjkmnpqrstvwxyz01';
const POST_PATH = `/v1/workspaces/ws_1/posts/${POST_ID}`;
const COVER = 'https://media.example.test/cover.webp';

const CHANNELS = [
  channel('acct_li', 'linkedin', 'Ada on LinkedIn'),
  channel('acct_th', 'threads', 'Ada on Threads'),
];

const VIDEO = {
  ...MEDIA_ASSET,
  id: OLD,
  kind: 'video',
  mime: 'video/mp4',
  width: 1080,
  height: 1920,
  durationMs: 12_000,
  frameRate: 30,
  original: 'cleared',
  rejectedReason: null,
  duplicateOf: null,
  previewUrl: COVER,
  playUrl: null,
};

function item(text: string) {
  return {
    position: 0,
    role: 'main',
    doc: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] },
    media: [{ mediaId: OLD, altText: 'A cat', position: 0 }],
  };
}

const DRAFT = {
  ...post('draft', 'draft'),
  id: POST_ID,
  seriesId: null,
  items: [item('Hello')],
  variants: [{ items: [item('Custom')] }],
  destinations: CHANNELS.map((c, index) => ({
    ...post('draft', 'draft').destinations[index],
    accountId: c.id,
    provider: c.provider,
    publishType: 'video',
    variant: index === 0 ? null : 0,
  })),
};

type Uploaded = Partial<typeof VIDEO> & { readonly state?: string };

function server(uploads: readonly Uploaded[], old: Uploaded = {}) {
  let started = 0;
  return (call: Call): Response | undefined => {
    if (call.path.endsWith('/channels')) return Response.json({ items: CHANNELS });
    if (call.path === `${MEDIA}/${OLD}`) return Response.json({ ...VIDEO, ...old });
    if (call.path === POST_PATH) return Response.json(DRAFT);
    if (call.path === `${MEDIA}/uploads`) {
      started++;
      const { aiGenerated = false } = call.body as { aiGenerated?: boolean };
      const id = `upload_${started}`;
      const media = { ...VIDEO, id, state: 'uploading', original: null, aiGenerated };
      const body = { media, partSize: 100, partCount: 1, expiresAt: '2026-10-28T08:00:00.000Z' };
      return Response.json(body, { status: 201 });
    }
    if (call.path.includes('/parts/')) return Response.json({ part: 1, bytes: 6 });
    if (call.path.endsWith('/complete')) {
      return Response.json({ ...VIDEO, original: 'stored', ...uploads[started - 1] });
    }
    return undefined;
  };
}

function mp4(name = 'clip.mp4'): File {
  return new File([new Uint8Array(6)], name, { type: 'video/mp4' });
}

const DELETED = /^The file of this video was deleted after publishing\./;

async function openWith(respond: ReturnType<typeof server>) {
  const mounted = mount(respond, `/compose?post=${POST_ID}`);
  await screen.findByText(DELETED, {}, COLD);
  return mounted;
}

const open = (...uploads: Uploaded[]) => openWith(server(uploads));

function labelsSent(calls: readonly Call[]) {
  return calls
    .filter((call) => call.path === `${MEDIA}/uploads`)
    .map((call) => (call.body as { aiGenerated?: boolean }).aiGenerated);
}

function sent(calls: readonly Call[]): unknown {
  return calls.find((call) => call.method === 'PATCH')?.body;
}

warmUp(async () => {
  await open();
  await screen.findByLabelText('Text', {}, COLD);
});

describe('a video that was deleted after publishing', () => {
  it('shows its cover and can stay in a saved draft', async () => {
    const { mutations } = await open();
    expect(document.querySelector(`img[src="${COVER}"]`)).not.toBeNull();
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'New text' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(sent(mutations())).toBeDefined());
    expect(sent(mutations())).toMatchObject({
      items: [{ media: [{ mediaId: OLD, altText: 'A cat' }] }],
    });
  });

  it('offers no moment for its cover until its file is back', async () => {
    await open({ id: OLD });
    expect(screen.queryByRole('button', { name: 'Choose a moment' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Upload an image' })).toBeDefined();
    pickFiles([mp4()]);
    expect(await screen.findByRole('button', { name: 'Choose a moment' })).toBeDefined();
  });

  it('stops the post from going out', async () => {
    const { mutations } = await open();
    fireEvent.click(screen.getByRole('radio', { name: 'Publish now' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Publish now' }));
    await screen.findByText(
      'The video was deleted after publishing. Add it again to publish this post.',
    );
    expect(mutations()).toEqual([]);
  });

  it('is back when the same file is added, also for the channel with its own text', async () => {
    const { mutations } = await open({ id: OLD });
    pickFiles([mp4()]);
    await screen.findByText(
      'This is the same file, so the video is back in every post that uses it.',
    );
    expect(screen.queryByText(DELETED)).toBeNull();
    expect(screen.queryByText(/^This change doesn't reach/)).toBeNull();
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'New text' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(sent(mutations())).toBeDefined());
    const media = [{ mediaId: OLD, altText: 'A cat' }];
    expect(sent(mutations())).toMatchObject({
      items: [{ media }],
      variants: [{ items: [{ media }] }],
    });
  });

  it('is not called back any more when the server refuses the post and its file is gone', async () => {
    await open({ id: OLD });
    pickFiles([mp4()]);
    await screen.findByText(/^This is the same file, so the video is back/);
    fireEvent.click(screen.getByRole('radio', { name: 'Publish now' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Publish now' }));
    await screen.findByText(DELETED);
    expect(screen.queryByText(/^This is the same file/)).toBeNull();
  });

  it('gives way to another file in the whole post, and says that it is a new video', async () => {
    const { mutations } = await open({ id: NEW });
    pickFiles([mp4()]);
    await screen.findByText(/^This isn't the same file, so it was added as a new video\./);
    fireEvent.click(await screen.findByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(sent(mutations())).toBeDefined());
    const media = [{ mediaId: NEW, altText: 'A cat' }];
    expect(sent(mutations())).toMatchObject({
      items: [{ media }],
      variants: [{ items: [{ media }] }],
    });
  });

  it('can be added once more after a file that was rejected, but not after one that is ready', async () => {
    await open(
      { id: NEW, state: 'rejected', original: null, rejectedReason: 'video_unreadable' } as never,
      {
        id: OLD,
      },
    );
    pickFiles([mp4('broken.mp4')]);
    await screen.findByRole('alert');
    pickFiles([mp4()]);
    await screen.findByText(/^This is the same file/);
    pickFiles([mp4('third.mp4')]);
    await screen.findByText('A post can have only one video.');
  });

  it('hands its AI label to the video that takes its place, also at a second try', async () => {
    const broken = { id: NEW, state: 'rejected', original: null } as never;
    const old = { aiGenerated: true };
    const { mutations } = await openWith(server([broken, { id: NEW, ...old }], old));
    pickFiles([mp4('broken.mp4')]);
    await screen.findByRole('alert');
    pickFiles([mp4()]);
    await screen.findByText(/^This isn't the same file/);
    expect(labelsSent(mutations())).toEqual([true, true]);
    expect(screen.getByRole('checkbox', { name: 'The video is AI-generated' })).toMatchObject({
      checked: true,
    });
    screen.getByText(/You can remove the label in the media library/);
  });

  it("doesn't label the new video when the old one had no label", async () => {
    const { mutations } = await open({ id: NEW });
    pickFiles([mp4()]);
    await screen.findByText(/^This isn't the same file/);
    expect(labelsSent(mutations())).toEqual([undefined]);
  });

  it("doesn't mix with images", async () => {
    await open();
    pickFiles([jpeg('cat.jpg')]);
    await screen.findByText('A post can have images or one video, not both.');
    expect(screen.getByText(DELETED)).toBeDefined();
  });

  it('is asked for again with a button that opens the file picker', async () => {
    await open();
    const opened = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: 'Add the video again' }));
    expect(opened).toHaveBeenCalledTimes(1);
  });
});
