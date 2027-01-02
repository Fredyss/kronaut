// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mediaOf } from '../../../records/channels/testing/post-types.ts';
import { type Call, channel, mount, pickFiles, post, warmComposer } from '../testing.tsx';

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

const BASE = '/v1/workspaces/ws_1';
const VIDEO_ID = 'media_01jbcdefghjkmnpqrstvwxyzvv';
const MEDIA = `${BASE}/media`;

const TIKTOK_VIDEO = {
  id: 'video',
  media: mediaOf('tiktok', 'video'),
  text: [{ counting: 'utf16', max: 2200 }],
  maxLinks: null,
  maxHashtags: null,
  maxMentions: null,
  imageAspect: null,
  video: {
    mimes: ['video/mp4'],
    maxBytes: 4_000_000_000,
    minDurationMs: 0,
    maxDurationMs: 600_000,
    aspect: null,
    maxFrameRate: 60,
    maxPixels: null,
    minWidth: null,
    minHeight: null,
  },
};

const TIKTOK = { ...channel('acct_tt', 'tiktok', 'Ada on TikTok'), postTypes: [TIKTOK_VIDEO] };

const LIVE = {
  nickname: 'ada.makes',
  avatarUrl: null,
  options: {
    privacyLevel: ['PUBLIC_TO_EVERYONE', 'SELF_ONLY'].map((value) => ({ value, label: value })),
  },
  disabled: ['allowDuet'],
  maxVideoDurationSec: 600,
  appReviewed: true,
};

function asset(state: string) {
  return {
    id: VIDEO_ID,
    kind: 'video',
    mime: 'video/mp4',
    bytes: 6,
    width: 1080,
    height: 1920,
    durationMs: 12_000,
    frameRate: 30,
    sha256: null,
    state,
    aiGenerated: false,
    rejectedReason: null,
    duplicateOf: null,
  };
}

function created(summary: string) {
  const base = post(summary, summary);
  const destination = { ...base.destinations[0], id: 'destination_tt', accountId: 'acct_tt' };
  return { ...base, destinations: [{ ...destination, provider: 'tiktok', publishType: 'video' }] };
}

function server(call: Call): Response | undefined {
  if (call.path === `${BASE}/channels`) return Response.json({ items: [TIKTOK] });
  if (call.path === `${BASE}/channels/acct_tt/live-options`) return Response.json(LIVE);
  if (call.path === `${MEDIA}/uploads`) {
    const body = { media: asset('uploading'), partSize: 6, partCount: 1, expiresAt: '2099-01-01' };
    return Response.json(body, { status: 201 });
  }
  if (call.path.includes('/parts/')) return Response.json({ part: 1, bytes: 6 });
  if (call.path.endsWith('/complete') || call.path === `${MEDIA}/${VIDEO_ID}`) {
    return Response.json(asset('ready'));
  }
  if (call.path === `${BASE}/posts`) return Response.json(created('draft'), { status: 201 });
  if (call.path.endsWith('/schedule')) return Response.json(created('scheduled'));
  return undefined;
}

warmComposer();

describe('TikTok consent in the composer', () => {
  it('holds the schedule until a privacy level is picked, then sends the consent', async () => {
    const { router, mutations } = mount(server);
    fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'Watch' } });
    pickFiles([new File([new Uint8Array(6)], 'clip.mp4', { type: 'video/mp4' })]);
    await screen.findByText(/^Ready/);
    fireEvent.click(screen.getByRole('checkbox', { name: /Ada on TikTok/ }));

    expect(await screen.findByText('Posting as ada.makes')).toBeDefined();
    const publish = screen.getByRole('button', { name: 'Publish now' }) as HTMLButtonElement;
    expect(publish.disabled).toBe(true);
    const first = screen.getByRole('button', { name: 'Finish the TikTok settings first' });
    expect(publish.getAttribute('aria-describedby')).toBe(first.id);
    fireEvent.click(first);
    await waitFor(() =>
      expect(document.activeElement?.contains(screen.getByText('Posting as ada.makes'))).toBe(true),
    );
    expect(document.activeElement).not.toBe(document.body);
    expect((screen.getByRole('checkbox', { name: /Duet/ }) as HTMLInputElement).disabled).toBe(
      true,
    );
    expect(
      screen.getByText("By posting, you agree to TikTok's Music Usage Confirmation."),
    ).toBeDefined();
    fireEvent.click(screen.getByRole('radio', { name: 'Everyone' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Comment' }));
    expect(publish.disabled).toBe(false);
    expect(screen.queryByRole('button', { name: 'Finish the TikTok settings first' })).toBeNull();
    fireEvent.click(publish);

    await waitFor(() => expect(router.state.location.pathname).toBe('/posts/post_1'));
    const schedule = mutations().find((c) => c.path.endsWith('/schedule'));
    expect(schedule?.body).toEqual({
      expectedVersion: 1,
      mode: 'asap',
      consent: {
        destination_tt: {
          privacyLevel: 'PUBLIC_TO_EVERYONE',
          allowComment: true,
          allowDuet: false,
          allowStitch: false,
          disclosure: { yourBrand: false, brandedContent: false },
        },
      },
    });
  });
});
