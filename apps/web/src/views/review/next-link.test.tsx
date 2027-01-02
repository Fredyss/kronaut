// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';
import { clearDrafts } from './drafts.ts';
import { failure, refetch, start, startFailing, verify } from './testing.tsx';

afterEach(() => {
  cleanup();
  clearDrafts();
});

warmUp(async () => {
  start('/review#good-token');
  await screen.findByText('Spring sale', {}, COLD);
});

const DECISIONS = '/v1/review/approval-requests/apr_1/decisions';

// A press whose answer comes only once the page shows the next link.
async function pressThenMoveOn(path: string, press: string) {
  const { state, router, queryClient } = start('/review#good-token');
  state.links = { 'good-second': { text: 'Winter sale' } };
  const { promise, resolve } = Promise.withResolvers<void>();
  return {
    state,
    async moveOn() {
      state.held = { path, until: promise };
      fireEvent.click(screen.getByRole('button', { name: press }));
      await waitFor(() => expect(state.held).toBeNull());
      act(() => router.history.push('/review#good-second'));
      await screen.findByText('Winter sale');
    },
    async answer() {
      const isOpen = () => queryClient.isMutating() > 0;
      expect(isOpen()).toBe(true);
      resolve();
      await waitFor(() => expect(isOpen()).toBe(false));
    },
  };
}

async function typeCode(code: string) {
  fireEvent.click(await screen.findByRole('button', { name: 'Email me a code' }));
  const field = await screen.findByLabelText('Code from the email');
  fireEvent.change(field, { target: { value: code } });
}

// A language switch builds the page again from what it keeps, where a late answer would leave its mark.
async function codeAfterSwitch(): Promise<HTMLInputElement | null> {
  fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'sk' } });
  await screen.findByText('Komentáre', {}, COLD);
  return document.querySelector('input[name=code]');
}

it('asks for a code anew when the one for the link before is sent late', async () => {
  const { moveOn, answer } = await pressThenMoveOn('/v1/review/code', 'Email me a code');
  await screen.findByRole('button', { name: 'Email me a code' });
  await moveOn();
  await answer();
  expect(await codeAfterSwitch()).toBeNull();
});

it('keeps the code typed for the new link when the one before is confirmed late', async () => {
  const { moveOn, answer } = await pressThenMoveOn('/v1/review/code/verify', 'Confirm');
  await typeCode('123456');
  await moveOn();
  await typeCode('42');
  await answer();
  expect((await codeAfterSwitch())?.value).toBe('42');
});

it.each([
  ['goes through', null, 'You approved this post.'],
  ['fails', failure(500, 'internal'), "Your decision wasn't saved. Try again."],
])(
  'offers the choices of the new link when a decision under the one before %s late',
  async (_, decideError, said) => {
    const { state, moveOn, answer } = await pressThenMoveOn(DECISIONS, 'Approve');
    await verify();
    state.decideError = decideError;
    await moveOn();
    state.decision = null;
    await answer();
    expect(screen.queryByText(said)).toBeNull();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeDefined();
  },
);

describe('a decision while the same link is opened again', () => {
  async function decideThenReopen(decideError: Response | null) {
    const { state, router, opens } = start('/review#good-token');
    await verify();
    state.decideError = decideError;
    const { promise, resolve } = Promise.withResolvers<void>();
    state.held = { path: DECISIONS, until: promise };
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await waitFor(() => expect(state.held).toBeNull());
    act(() => router.history.push('/review#good-token'));
    await waitFor(() => expect(opens).toHaveLength(2));
    return resolve;
  }

  it('is still on its way, and says when it failed', async () => {
    const answer = await decideThenReopen(failure(500, 'internal'));
    await screen.findByText('Saving…');
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Reject' }).disabled).toBe(true);
    answer();
    await screen.findByText("Your decision wasn't saved. Try again.");
  });

  it('says what was decided when that closed the request', async () => {
    const answer = await decideThenReopen(null);
    answer();
    await screen.findByText('You rejected this post.');
  });

  it('keeps what an answer said before the link is open again', async () => {
    const { state, router, opens, queryClient } = start('/review#good-token');
    await verify();
    const opened = Promise.withResolvers<void>();
    const decided = Promise.withResolvers<void>();
    state.held = { path: DECISIONS, until: decided.promise };
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await waitFor(() => expect(state.held).toBeNull());
    state.held = { path: '/v1/review/open', until: opened.promise };
    act(() => router.history.push('/review#good-token'));
    await waitFor(() => expect(opens).toHaveLength(2));
    decided.resolve();
    await waitFor(() => expect(queryClient.isMutating()).toBe(0));
    opened.resolve();
    await screen.findByText('You rejected this post.');
  });
});

it('offers the choices of the new link after a decision under the one before', async () => {
  const { state, router } = start('/review#good-token');
  state.links = { 'good-second': { text: 'Winter sale' } };
  await verify();
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  await screen.findByText('You approved this post.');
  act(() => router.history.push('/review#good-second'));
  state.decision = null;
  await screen.findByText('Winter sale');
  expect(screen.queryByText('You approved this post.')).toBeNull();
  expect(screen.getByRole('button', { name: 'Approve' })).toBeDefined();
});

const NOT_SENT = "Your comment wasn't sent. Try again.";

describe('a comment that was typed', () => {
  const field = () => screen.findByLabelText<HTMLTextAreaElement>('Add a comment');
  const type = async (value: string) => fireEvent.change(await field(), { target: { value } });
  const COMMENTS = '/v1/review/posts/pst_1/comments';

  it.each([
    ['is dropped for another link', 'good-second', ''],
    ['stays for the same link', 'good-token', 'Nice'],
  ])('%s', async (_, token, text) => {
    const { router, opens } = start('/review#good-token');
    await type('Nice');
    act(() => router.history.push(`/review#${token}`));
    await waitFor(() => expect(opens).toHaveLength(2));
    await waitFor(async () => expect((await field()).value).toBe(text));
  });

  async function sending(commentError: Response | null = null) {
    const started = start('/review#good-token');
    started.state.commentError = commentError;
    await type('Nice');
    await screen.findByText('No comments yet.');
    const { promise, resolve } = Promise.withResolvers<void>();
    started.state.held = { path: COMMENTS, until: promise };
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    await waitFor(() => expect(started.state.held).toBeNull());
    return { ...started, resolve };
  }

  it('is gone once it is sent, also after the same link was opened again', async () => {
    const { router, opens, resolve } = await sending();
    act(() => router.history.push('/review#good-token'));
    await waitFor(() => expect(opens).toHaveLength(2));
    expect((await field()).value).toBe('Nice');
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Sending…' });
    expect(button.disabled).toBe(true);
    resolve();
    await waitFor(async () => expect((await field()).value).toBe(''));
    expect(screen.getByRole('button', { name: 'Send comment' })).toBeDefined();
  });

  it('says that it was not sent, also after the same link was opened again', async () => {
    const { router, opens, resolve } = await sending(new Response(null, { status: 500 }));
    act(() => router.history.push('/review#good-token'));
    await waitFor(() => expect(opens).toHaveLength(2));
    resolve();
    await screen.findByText(NOT_SENT);
    expect((await field()).value).toBe('Nice');
  });

  it('holds nothing up for another link that shares the same post', async () => {
    const { router, opens, resolve } = await sending();
    act(() => router.history.push('/review#good-second'));
    await waitFor(() => expect(opens).toHaveLength(2));
    await waitFor(async () => expect((await field()).value).toBe(''));
    await type('Nice');
    const button = screen.getByRole<HTMLButtonElement>('button', { name: 'Send comment' });
    expect(button.disabled).toBe(false);
    resolve();
    await screen.findByText('Nice', { selector: 'p' });
    expect((await field()).value).toBe('Nice');
  });

  it('stays when it was changed while the one before was sent', async () => {
    const { resolve } = await sending();
    await type('Nice, and one more thing');
    resolve();
    await screen.findByText('Nice', { selector: 'p' });
    expect((await field()).value).toBe('Nice, and one more thing');
  });
});

it('opens a new link in the page that said the old one has ended', async () => {
  const { state, queryClient, router } = start('/review#good-token');
  await screen.findByText('Spring sale');
  state.cookie = false;
  await refetch(queryClient, 'session');
  await screen.findByText("This review link doesn't work");
  act(() => router.history.push('/review#good-new-token'));
  await screen.findByText('Spring sale');
  expect(router.state.location.hash).toBe('');
});

it('offers a retry when a new link can not be opened after the old one has ended', async () => {
  const { state, queryClient, router } = start('/review#good-token');
  await screen.findByText('Spring sale');
  state.cookie = false;
  await refetch(queryClient, 'session');
  await screen.findByText("This review link doesn't work");
  state.openFailures = 1;
  act(() => router.history.push('/review#good-new-token'));
  fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
  await screen.findByText('Spring sale');
});

it('never shows the posts of the link before under a new one', async () => {
  const { state, router } = startFailing('');
  await screen.findByText('Spring sale');
  state.failing = '/v1/review/posts';
  act(() => router.history.push('/review#good-new-token'));
  await screen.findByText("The posts couldn't be loaded.");
  expect(screen.queryByText('Spring sale')).toBeNull();
});

it('opens a link again that it had before another one', async () => {
  const { state, router } = start('/review#good-a');
  state.links = {
    'good-a': { name: 'Clara', text: 'Spring sale' },
    'good-b': { name: 'Boris', text: 'Winter sale' },
  };
  for (const [token, name, text] of [
    ['good-b', 'Boris', 'Winter sale'],
    ['good-a', 'Clara', 'Spring sale'],
  ] as const) {
    await waitFor(() => expect(router.state.location.hash).toBe(''));
    act(() => router.history.push(`/review#${token}`));
    await screen.findByText(text);
    expect(screen.getByText(new RegExp(`^Hello ${name}`))).toBeDefined();
  }
});

it('opens the same link again after its session has ended', async () => {
  const { state, queryClient, router, opens } = start('/review#good-token');
  await screen.findByText('Spring sale');
  state.cookie = false;
  await refetch(queryClient, 'session');
  await screen.findByText(/Open the link from your message again/);
  act(() => router.history.push('/review#good-token'));
  await screen.findByText('Spring sale');
  expect(opens).toHaveLength(2);
});

it('stops opening a link that a newer one replaces', async () => {
  const { state, router, opens } = start('/review#good-a');
  const { promise, resolve } = Promise.withResolvers<void>();
  state.held = { path: '/v1/review/open', until: promise };
  state.links = { 'good-b': { text: 'Winter sale' } };
  await waitFor(() => expect(router.state.location.hash).toBe(''));
  act(() => router.history.push('/review#good-b'));
  await screen.findByText('Winter sale');
  expect(opens.map(({ signal }) => signal.aborted)).toEqual([true, false]);
  resolve();
});

it('names nobody from the link before when a new one can not be opened', async () => {
  const { state, router } = start('/review#good-token');
  await screen.findByText(/^Hello Clara/);
  state.openFailures = 1;
  act(() => router.history.push('/review#good-new-token'));
  await screen.findByRole('button', { name: 'Try again' });
  expect(screen.queryByText(/Clara/)).toBeNull();
});

it('keeps refusing a link that does not work in another language', async () => {
  const { router } = start('/review#good-token');
  await screen.findByText('Spring sale');
  act(() => router.history.push('/review#revoked-token'));
  await screen.findByText("This review link doesn't work");
  fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'sk' } });
  await screen.findByText('Tento odkaz na posúdenie nefunguje');
  expect(screen.queryByText('Spring sale')).toBeNull();
});

it('starts the code step anew with a new link', async () => {
  const { router, state } = start('/review#good-token');
  state.links = { 'good-new-token': { text: 'Winter sale' } };
  fireEvent.click(await screen.findByRole('button', { name: 'Email me a code' }));
  fireEvent.change(await screen.findByLabelText('Code from the email'), {
    target: { value: '123' },
  });
  act(() => router.history.push('/review#good-new-token'));
  await screen.findByText('Winter sale');
  expect(screen.queryByLabelText('Code from the email')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Email me a code' }));
  const field = await screen.findByLabelText<HTMLInputElement>('Code from the email');
  expect(field.value).toBe('');
});
