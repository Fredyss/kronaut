// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { channel, mount, type Override, post } from './testing.tsx';

vi.mock('./content/editor.tsx', async () => ({
  default: (await import('./testing.tsx')).MockEditor,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const POST_ID = 'post_01jbcdefghjkmnpqrstvwxyz01';
const POST_PATH = `/v1/workspaces/ws_1/posts/${POST_ID}`;

function doc(text: string) {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

function stored(state: 'draft' | 'scheduled') {
  const base = post(state, state);
  return {
    ...base,
    id: POST_ID,
    version: 4,
    seriesId: null,
    items: [{ position: 0, role: 'main', doc: doc('Hello'), media: [] }],
    variants: [],
    destinations: [
      { ...base.destinations[0], accountId: 'acct_bsky', publishType: 'post', variant: null },
    ],
    ...(state === 'draft'
      ? {}
      : {
          scheduleMode: 'instant',
          scheduleLocal: '2999-03-01T09:30:00',
          scheduleTz: 'Europe/Bratislava',
        }),
  };
}

const NOW_DRAFT = 'The post is now a draft. Saving again continues from there.';
const RISK = {
  error: {
    code: 'unprocessable',
    message: '',
    details: [{ path: 'body.acknowledgeDuplicate', code: 'duplicate_risk' }],
  },
};

function open(state: 'draft' | 'scheduled', silent: Override = () => undefined) {
  return mount((call, count) => {
    const unanswered = silent(call, count);
    if (unanswered !== undefined) return unanswered;
    if (call.path.endsWith('/channels')) {
      return Response.json({ items: [channel('acct_bsky', 'bluesky', 'Ada on Bluesky')] });
    }
    if (/\/(schedule|reschedule)$/.test(call.path)) {
      const { acknowledgeDuplicate } = call.body as { acknowledgeDuplicate?: boolean };
      return acknowledgeDuplicate === true
        ? Response.json(stored('scheduled'))
        : Response.json(RISK, { status: 422 });
    }
    if (call.path.endsWith('/unschedule') || call.method === 'PATCH') {
      return Response.json({ ...stored('draft'), version: 5 });
    }
    return call.path === POST_PATH ? Response.json(stored(state)) : undefined;
  }, `/compose?post=${POST_ID}`);
}

async function agree(): Promise<void> {
  const box = await screen.findByRole('checkbox', { name: 'This may post twice' });
  const confirm = screen.getByRole('button', { name: 'Send again anyway' });
  expect((confirm as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(box);
  fireEvent.click(confirm);
}

describe('scheduling a post that may already be live', () => {
  it('asks first, then schedules with the yes', async () => {
    const { mutations, router } = open('draft');
    fireEvent.click(await screen.findByRole('radio', { name: 'Publish now' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Publish now' }));
    await agree();
    await waitFor(() => expect(router.state.location.pathname).toBe(`/posts/${POST_ID}`));
    const sent = mutations().filter((call) => call.path === `${POST_PATH}/schedule`);
    expect(sent.map((call) => call.body)).toEqual([
      { expectedVersion: 4, mode: 'asap' },
      { expectedVersion: 4, mode: 'asap', acknowledgeDuplicate: true },
    ]);
  });

  it('asks first when only the time moves', async () => {
    const { mutations } = open('scheduled');
    fireEvent.change(await screen.findByLabelText('Time'), { target: { value: '10:45' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Schedule' }));
    await agree();
    await waitFor(() => expect(mutations()).toHaveLength(2));
    expect(mutations().map((call) => call.path)).toEqual([
      `${POST_PATH}/reschedule`,
      `${POST_PATH}/reschedule`,
    ]);
    expect(mutations()[1]?.body).toMatchObject({ acknowledgeDuplicate: true });
  });

  it('sends nothing more when the person says not now', async () => {
    const { mutations } = open('scheduled');
    fireEvent.change(await screen.findByLabelText('Time'), { target: { value: '10:45' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Schedule' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Not now' }));
    await waitFor(() =>
      expect(screen.queryByRole('checkbox', { name: 'This may post twice' })).toBeNull(),
    );
    expect(mutations()).toHaveLength(1);
    expect(screen.queryByText(NOW_DRAFT)).toBeNull();
  });

  it('says that an edited post is a draft now, with the question and after "Not now"', async () => {
    const { mutations } = open('scheduled');
    fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'Edited' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Schedule' }));
    await screen.findByRole('checkbox', { name: 'This may post twice' });
    screen.getByText(NOW_DRAFT);
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    await waitFor(() =>
      expect(screen.queryByRole('checkbox', { name: 'This may post twice' })).toBeNull(),
    );
    screen.getByText(NOW_DRAFT);
    expect(mutations().map((call) => call.path.replace(POST_PATH, ''))).toEqual([
      '/unschedule',
      '',
      '/schedule',
    ]);
  });

  it('does not say that it is a draft when an earlier schedule got no answer', async () => {
    open('scheduled', ({ path }, count) =>
      path.endsWith('/schedule') && count === 1 ? new Response(null, { status: 503 }) : undefined,
    );
    fireEvent.change(await screen.findByLabelText('Text'), { target: { value: 'Edited' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Schedule' }));
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: 'Schedule' }));
    await screen.findByRole('checkbox', { name: 'This may post twice' });
    expect(screen.queryByText(NOW_DRAFT)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    await waitFor(() =>
      expect(screen.queryByRole('checkbox', { name: 'This may post twice' })).toBeNull(),
    );
    expect(screen.queryByText(NOW_DRAFT)).toBeNull();
  });
});
