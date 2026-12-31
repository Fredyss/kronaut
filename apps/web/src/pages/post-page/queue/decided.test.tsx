// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ME_KEY, type Me } from '../../../base/api/me.ts';
import { loadLocale } from '../../../base/locale/i18n.ts';
import { COLD, warmUp } from '../../../composer/compose/testing.tsx';
import { requestOf, WS, waitingPost } from '../testing.tsx';
import {
  BOUND,
  button,
  FIRST,
  mountQueue as mount,
  pathOf,
  pressable,
  SECOND,
} from './testing.tsx';

afterEach(cleanup);

const THIRD = waitingPost('post_3', 'Set break');
const UNSCHEDULED = "It isn't scheduled yet.";
const SCHEDULE = 'Schedule as approved';
const ALL_DONE = /Nothing else waits for approval\./;

async function approve(page: ReturnType<typeof mount>, next: string) {
  fireEvent.click(await pressable('Approve'));
  await waitFor(() => expect(pathOf(page)).toBe(`/posts/${next}`));
}

async function notice(text: string | RegExp) {
  const said = await screen.findByText(text);
  return within(said.closest('[role=status]') as HTMLElement);
}

const schedules = (page: ReturnType<typeof mount>) =>
  page.writes().filter(({ path }) => path.endsWith('/schedule'));

warmUp(async () => {
  mount();
  await screen.findByRole('navigation', { name: 'To approve' }, COLD);
  await screen.findByRole('button', { name: 'Approve' }, COLD);
});

describe('an approved post without a schedule', () => {
  it('is still named when a language came from another tab before the approval', async () => {
    await loadLocale('sk');
    const page = mount({ request: BOUND });
    await pressable('Approve');
    act(() => {
      page.queryClient.setQueryData<Me>(
        ME_KEY,
        (me) => me && { ...me, user: { ...me.user, locale: 'sk' } },
      );
    });
    await approve(page, 'post_2');
    expect((await notice('You approved “Doors at ten”.')).getByText(UNSCHEDULED)).toBeDefined();
    expect(document.documentElement.lang).toBe('en');
  });

  it('says so on the next post and schedules at the approved time from there', async () => {
    const page = mount({ request: BOUND });
    await approve(page, 'post_2');
    const said = await notice('You approved “Doors at ten”.');
    expect(said.getByText(UNSCHEDULED)).toBeDefined();
    expect(schedules(page)).toEqual([]);

    fireEvent.click(said.getByRole('button', { name: SCHEDULE }));
    const done = await screen.findByText(/^Scheduled for Jan 2, 2099, 10:30\sAM \(Europe/);
    expect(screen.queryByText(UNSCHEDULED)).toBeNull();
    expect(screen.queryByRole('button', { name: SCHEDULE })).toBeNull();
    await waitFor(() => expect(document.activeElement?.contains(done)).toBe(true));
    expect(schedules(page)).toEqual([
      {
        method: 'POST',
        path: `${WS}/posts/post_1/schedule`,
        body: {
          expectedVersion: 4,
          mode: 'instant',
          scheduleLocal: '2099-01-02T10:30:00',
          scheduleTz: 'Europe/Bratislava',
        },
      },
    ]);
    expect(pathOf(page)).toBe('/posts/post_2');
  });

  it('shows why scheduling failed and still says that it is not scheduled', async () => {
    const refusal = {
      error: { code: 'unprocessable', message: '', details: [{ path: 'body', code: 'in_past' }] },
    };
    const page = mount({
      request: BOUND,
      answer: ({ path }) =>
        path.endsWith('/schedule') ? Response.json(refusal, { status: 422 }) : undefined,
    });
    await approve(page, 'post_2');
    fireEvent.click(await pressable(SCHEDULE));
    const said = await notice('You approved “Doors at ten”.');
    expect((await said.findByRole('alert')).textContent).toMatch(/^That time has already passed/);
    expect(screen.getByText(UNSCHEDULED)).toBeDefined();
    expect((await pressable(SCHEDULE)).disabled).toBe(false);
  });

  it('asks before it schedules a post that may already be live', async () => {
    const details = [{ path: 'body.acknowledgeDuplicate', code: 'duplicate_risk' }];
    const risk = { error: { code: 'unprocessable', message: '', details } };
    const agreed = (body: unknown) =>
      (body as { acknowledgeDuplicate?: boolean }).acknowledgeDuplicate === true;
    const page = mount({
      request: BOUND,
      answer: ({ path, body }) =>
        path.endsWith('/schedule') && !agreed(body)
          ? Response.json(risk, { status: 422 })
          : undefined,
    });
    await approve(page, 'post_2');
    fireEvent.click(await pressable(SCHEDULE));
    fireEvent.click(await screen.findByRole('checkbox', { name: 'This may post twice' }));
    fireEvent.click(screen.getByRole('button', { name: 'Send again anyway' }));
    await notice(/^Scheduled for/);
    expect(schedules(page).map(({ body }) => agreed(body))).toEqual([false, true]);
  });

  it('links to the post for a time when none was asked for', async () => {
    const page = mount();
    await approve(page, 'post_2');
    const said = await notice('You approved “Doors at ten”.');
    expect(said.getByText(UNSCHEDULED)).toBeDefined();
    expect(said.queryByRole('button')).toBeNull();
    fireEvent.click(said.getByRole('link', { name: 'Pick a time' }));
    await waitFor(() => expect(pathOf(page)).toBe('/posts/post_1'));
    expect(page.router.state.location.hash).toBe('approval');
    expect(await screen.findByRole('button', { name: 'Schedule' })).toBeDefined();
  });

  it('stays listed while more posts are approved, until it is scheduled', async () => {
    const page = mount({ posts: [FIRST, SECOND, THIRD], request: BOUND });
    await approve(page, 'post_2');
    await approve(page, 'post_3');
    expect((await notice('You approved “Six kilometres”.')).getByText(UNSCHEDULED)).toBeDefined();
    const more = await screen.findByText("1 more approved post isn't scheduled yet");
    const older = within(more.closest('details') as HTMLElement);
    expect(older.getByText('You approved “Doors at ten”.')).toBeDefined();
    fireEvent.click(older.getByText(SCHEDULE));

    const top = await notice(/^Scheduled for/);
    expect(top.getByText('You approved “Doors at ten”.')).toBeDefined();
    expect(older.getByText('You approved “Six kilometres”.')).toBeDefined();
    expect(schedules(page).map(({ path }) => path)).toEqual([`${WS}/posts/post_1/schedule`]);
  });

  it('is announced when the reader left before the answer came', async () => {
    let answered: (() => void) | undefined;
    const held = new Promise<void>((resolve) => {
      answered = resolve;
    });
    const page = mount({
      request: BOUND,
      answer: ({ path }) =>
        path.endsWith('/decisions')
          ? held.then(() => requestOf('post_1', { ...BOUND, state: 'approved' }))
          : undefined,
    });
    fireEvent.click(await pressable('Approve'));
    await page.router.navigate({ to: '/inbox' });
    answered?.();
    expect(
      await screen.findByText(`You approved “Doors at ten”. ${UNSCHEDULED}`, {}, COLD),
    ).toBeDefined();
  });

  it('offers no scheduling to a person who may not schedule', async () => {
    const page = mount({
      request: BOUND,
      answer: ({ path }) =>
        path === '/v1/me'
          ? {
              user: { id: 'usr_1', displayName: 'Ada', email: 'a@example.test', locale: 'en' },
              workspaces: [{ id: 'ws_1', name: 'Studio', role: 'client', canApprove: true }],
            }
          : undefined,
    });
    await approve(page, 'post_2');
    const said = await notice('You approved “Doors at ten”.');
    expect(said.getByText(UNSCHEDULED)).toBeDefined();
    expect(said.queryByRole('button')).toBeNull();
    expect(said.getByRole('link', { name: 'Show it' })).toBeDefined();
  });
});

describe('what the notice claims', () => {
  it('says that another approval is needed while the request stays open', async () => {
    const page = mount({ request: { ...BOUND, state: 'open', requiredApprovals: 2 } });
    await approve(page, 'post_2');
    const said = await notice('You approved “Doors at ten”.');
    expect(said.getByText('It still needs another approval.')).toBeDefined();
    expect(said.queryByText(UNSCHEDULED)).toBeNull();
    expect(said.queryByRole('button')).toBeNull();
  });

  it('says that a series schedules its post, without a button', async () => {
    const page = mount({ posts: [{ ...FIRST, seriesId: 'series_1' }, SECOND], request: BOUND });
    await approve(page, 'post_2');
    const said = await notice('You approved “Doors at ten”.');
    expect(said.getByText(/^Its series schedules it within a few minutes/)).toBeDefined();
    expect(said.queryByText(UNSCHEDULED)).toBeNull();
    expect(said.queryByRole('button')).toBeNull();
    expect(said.getByRole('link', { name: 'Show it' })).toBeDefined();
  });

  it('says nothing about a schedule after a rejection', async () => {
    const page = mount({ posts: [FIRST] });
    fireEvent.click(await pressable('Reject'));
    expect(await screen.findByText(ALL_DONE)).toBeDefined();
    expect(screen.queryByText(UNSCHEDULED)).toBeNull();
    expect(pathOf(page)).toBe('/posts/post_1');
  });

  it.each([
    ['is cut', { posts: [FIRST], truncated: true }],
    ['still holds a post for others', { posts: [FIRST, SECOND], done: ['post_2'] }],
    ['cannot be loaded', { posts: [FIRST], fails: true }],
  ])('does not claim that nothing else waits when the list %s', async (_, scenario) => {
    let decided = false;
    const page = mount({
      posts: scenario.posts,
      truncated: 'truncated' in scenario,
      answer: ({ path }) => {
        if (path.endsWith('/decisions')) decided = true;
        if (path !== `${WS}/posts` || !('fails' in scenario) || !decided) return undefined;
        return Response.json({ error: { code: 'forbidden', message: '' } }, { status: 403 });
      },
    });
    if ('done' in scenario) {
      await page.router.navigate({
        to: '/posts/$postId',
        params: { postId: 'post_1' },
        state: { approvals: { done: scenario.done } },
      });
    }
    fireEvent.click(await pressable('Reject'));
    expect(await screen.findByText('You rejected “Doors at ten”.')).toBeDefined();
    expect(screen.queryByText(ALL_DONE)).toBeNull();
  });

  it('does not come back with Back or after a reload', async () => {
    const page = mount({ posts: [FIRST, SECOND, THIRD] });
    fireEvent.click(await pressable('Reject'));
    await screen.findByText('You rejected “Doors at ten”.');
    const { state } = page.router.state.location;
    expect(JSON.stringify(state)).not.toContain('Doors at ten');
    await page.router.navigate({ to: '/posts/$postId', params: { postId: 'post_3' } });
    await waitFor(() => expect(screen.queryByText('You rejected “Doors at ten”.')).toBeNull());
    page.router.history.back();
    await waitFor(() => expect(pathOf(page)).toBe('/posts/post_2'));
    await button('Approve');
    expect(screen.queryByText('You rejected “Doors at ten”.')).toBeNull();
  });
});
