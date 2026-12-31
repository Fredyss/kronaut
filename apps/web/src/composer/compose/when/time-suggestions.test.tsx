// @vitest-environment happy-dom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Temporal } from 'temporal-polyfill';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { COLD, channel, mount, type Override, warmComposer } from '../testing.tsx';

vi.mock('../content/editor.tsx', async () => ({
  default: (await import('../testing.tsx')).MockEditor,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const next = Temporal.Now.zonedDateTimeISO(zone)
  .add({ days: 3 })
  .with({ hour: 18, minute: 0, second: 0, millisecond: 0, microsecond: 0, nanosecond: 0 });
const EVENING = {
  days: 'weekdays',
  hour: 18,
  minute: 0,
  posts: 12,
  ratio: 2.1,
  nextAt: next.toInstant().toString(),
};
const BEST = { timezone: zone, measure: 'views', posts: 31, postsNeeded: 20, times: [EVENING] };

const CHANNELS = [
  channel('acct_bsky', 'bluesky', 'Ada on Bluesky'),
  channel('acct_li', 'linkedin', 'Ada on LinkedIn'),
  { ...channel('acct_th', 'threads', 'Ada on Threads'), insights: false, insightsAvailable: true },
];

function metrics(byChannel: Readonly<Record<string, unknown>>): Override {
  return ({ path }) => {
    if (path.endsWith('/channels')) return Response.json({ items: CHANNELS });
    const id = /\/channels\/(\w+)\/metrics$/.exec(path)?.[1];
    if (id === undefined) return undefined;
    return Response.json({ followers: [], before: null, bestTimes: byChannel[id] ?? null });
  };
}

async function schedule(override: Override, names: readonly RegExp[] = [/Ada on Bluesky/]) {
  const mounted = mount(override);
  await screen.findByLabelText('Text');
  for (const name of names) fireEvent.click(await screen.findByRole('checkbox', { name }));
  fireEvent.click(screen.getByRole('radio', { name: 'Schedule' }));
  return mounted;
}

const suggestions = () => screen.findByRole('list', { name: 'Best times to post' }, COLD);

warmComposer();

describe('best times in the composer', () => {
  it('fills in the date and time only when a person picks one', async () => {
    const { mutations } = await schedule(metrics({ acct_bsky: BEST }));
    const button = await within(await suggestions()).findByRole('button');
    expect(button.textContent).toContain(
      '12 posts, about 2.1× the views of similar posts at other times',
    );
    const time = screen.getByLabelText<HTMLInputElement>('Time');
    expect(time.value).toBe('');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(button);
    expect(screen.getByLabelText<HTMLInputElement>('Date').value).toBe(
      next.toPlainDate().toString(),
    );
    expect(time.value).toBe('18:00');
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(mutations()).toEqual([]);
  });

  it('says how many posts are needed, and names each channel', async () => {
    const few = { ...BEST, posts: 8, times: [] };
    const none = { ...BEST, posts: 25, times: [] };
    await schedule(metrics({ acct_bsky: few, acct_li: none }), [/on Bluesky/, /on LinkedIn/]);
    const list = await suggestions();
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(2));
    expect(within(list).queryByRole('button')).toBeNull();
    expect(list.textContent).toContain('Ada on Bluesky: Posts counted so far: 8 of 20 needed.');
    expect(list.textContent).toContain(
      'Ada on LinkedIn: No time stands out clearly yet in 25 measured posts. It takes about three months of posts, often more than 100.',
    );
  });

  it('leaves out a time that has passed', async () => {
    const past = { ...EVENING, hour: 9, nextAt: '2026-01-05T08:00:00Z' };
    await schedule(metrics({ acct_bsky: { ...BEST, times: [past, EVENING] } }));
    expect(within(await suggestions()).getAllByRole('button')).toHaveLength(1);
  });

  it('hides a channel, and the heading, once all its times have passed', async () => {
    const past = { ...EVENING, nextAt: '2026-01-05T08:00:00Z' };
    const both = [/on Bluesky/, /on LinkedIn/];
    await schedule(metrics({ acct_bsky: { ...BEST, times: [past] }, acct_li: BEST }), both);
    expect(within(await suggestions()).getAllByRole('listitem')).toHaveLength(1);
    fireEvent.click(screen.getByRole('checkbox', { name: /on LinkedIn/ }));
    expect(screen.queryByText('Best times to post')).toBeNull();
  });

  it('leaves out a channel without insights whose posts never count', async () => {
    const none = { ...BEST, posts: 0, times: [] };
    const both = [/on Threads/, /on LinkedIn/];
    await schedule(metrics({ acct_th: none, acct_li: none }), both);
    const list = await suggestions();
    await waitFor(() => expect(within(list).getAllByRole('listitem')).toHaveLength(1));
    expect(list.textContent).toContain('Ada on LinkedIn: Posts counted so far: 0 of 20 needed.');
  });

  it('leaves out a channel whose network reports no numbers', async () => {
    await schedule(metrics({ acct_li: BEST }), [/on Bluesky/, /on LinkedIn/]);
    const list = await suggestions();
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    expect(list.textContent).toContain('Ada on LinkedIn');
  });
});
