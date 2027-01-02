// @vitest-environment happy-dom

import type { QueryClient } from '@tanstack/react-query';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { COLD, warmUp } from '../../composer/compose/testing.tsx';
import { clearDrafts } from './drafts.ts';
import { failure, start, verify } from './testing.tsx';

afterEach(() => {
  cleanup();
  clearDrafts();
});

warmUp(async () => {
  start('/review#good-token');
  await screen.findByText('Spring sale', {}, COLD);
});

// Without the retries, which take seven seconds before a read counts as failed.
function startFailing(path: string) {
  const started = start('/review#good-token');
  started.state.failing = path;
  const { queries, ...rest } = started.queryClient.getDefaultOptions();
  started.queryClient.setDefaultOptions({ ...rest, queries: { ...queries, retry: false } });
  return started;
}

function refetch(queryClient: QueryClient, part: string): Promise<void> {
  return act(() => queryClient.refetchQueries({ queryKey: ['review', part] }));
}

describe('the review page', () => {
  it('trades the token for a cookie, drops it from the URL and shows the post', async () => {
    const { router, calls } = start('/review#good-token');

    await screen.findByText('Spring sale');
    expect(router.state.location.hash).toBe('');
    expect(calls[0]).toBe('POST /v1/review/open');
    expect(screen.getByText('Bakery')).toBeDefined();
    expect(screen.getByText(/Europe\/Bratislava/)).toBeDefined();
    expect(screen.getByText(/already approved this post/)).toBeDefined();
    expect(screen.getByRole('note').textContent).toContain('evil.example');
    expect(screen.getByRole('button', { name: 'Approve' }).hasAttribute('disabled')).toBe(true);
  });

  it('says the link no longer works when the token is refused', async () => {
    start('/review#revoked-token');
    await screen.findByText("This review link doesn't work");
  });

  it('asks for the emailed code before deciding, then records the decision', async () => {
    start('/review#good-token');
    fireEvent.click(await screen.findByRole('button', { name: 'Email me a code' }));
    const code = await screen.findByLabelText('Code from the email');

    fireEvent.change(code, { target: { value: '000000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await screen.findByText(/That code is wrong/);

    fireEvent.change(code, { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await screen.findByText(/You can approve or reject until/);

    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await screen.findByText('You approved this post.');
  });

  it('still says what the reviewer chose once a rejection closes the request', async () => {
    start('/review#good-token');
    await verify();
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await screen.findByText('You rejected this post.');
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  });

  it('keeps a playing video on its URL when the posts are read again', async () => {
    const { queryClient } = start('/review#good-token');
    const player = (await screen.findByLabelText('Shop tour')) as HTMLVideoElement;
    const first = player.getAttribute('src');
    Object.defineProperty(player, 'paused', { value: false, configurable: true });

    await act(() => queryClient.refetchQueries({ queryKey: ['review', 'posts'] }));
    await screen.findByText(/Read 2/);
    const after = screen.getByLabelText('Shop tour');
    expect(after).toBe(player);
    expect(after.getAttribute('src')).toBe(first);
  });

  it('moves a paused video to the newest URL at the same position', async () => {
    const { queryClient } = start('/review#good-token');
    const player = (await screen.findByLabelText('Shop tour')) as HTMLVideoElement;
    Object.defineProperty(player, 'paused', { value: false, configurable: true });
    await act(() => queryClient.refetchQueries({ queryKey: ['review', 'posts'] }));
    await screen.findByText(/Read 2/);

    player.currentTime = 42;
    fireEvent.pause(player);
    expect(player.getAttribute('src')).toContain('exp=2');
    fireEvent.loadedMetadata(player);
    expect(player.currentTime).toBe(42);
  });

  it('plays the new video at once when the creator swaps it mid-play', async () => {
    const { queryClient, state } = start('/review#good-token');
    const player = (await screen.findByLabelText('Shop tour')) as HTMLVideoElement;
    Object.defineProperty(player, 'paused', { value: false, configurable: true });
    state.assetId = 'media_2';

    await act(() => queryClient.refetchQueries({ queryKey: ['review', 'posts'] }));
    await screen.findByText(/Read 2/);
    const after = screen.getByLabelText('Shop tour');
    expect(after).not.toBe(player);
    expect(after.getAttribute('src')).toContain('exp=2');
  });

  it('reads the posts again when the video URL fails, and plays the new one', async () => {
    start('/review#good-token');
    const player = (await screen.findByLabelText('Shop tour')) as HTMLVideoElement;
    fireEvent.error(player);
    await screen.findByText(/Read 2/);
    expect(player.getAttribute('src')).toContain('exp=2');
  });

  it('keeps a refused decision on screen after the request closes', async () => {
    const { state } = start('/review#good-token');
    await verify();
    state.decideFails = true;
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await screen.findByText('This request is already closed or decided.');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull());
    expect(screen.getByText('This request is already closed or decided.')).toBeDefined();
  });

  it('keeps the confirmation across a language switch', async () => {
    start('/review#good-token');
    await verify();
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await screen.findByText('You rejected this post.');
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'sk' } });
    await screen.findByText('Tento príspevok ste zamietli.');
  });

  it('forgets an earlier choice once a new request opens on the post', async () => {
    const { queryClient, state } = start('/review#good-token');
    await verify();
    fireEvent.click(screen.getByRole('button', { name: 'Ask for changes' }));
    await screen.findByText('You asked for changes to this post.');

    Object.assign(state, { requestId: 'apr_2', decision: null, closed: false });
    await act(() => queryClient.refetchQueries({ queryKey: ['review', 'posts'] }));
    await screen.findByRole('button', { name: 'Reject' });
    state.closed = true;
    await act(() => queryClient.refetchQueries({ queryKey: ['review', 'posts'] }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull());
    expect(screen.queryByText('You asked for changes to this post.')).toBeNull();
  });

  it('sends a comment and lists it under the post', async () => {
    start('/review#good-token');
    const field = await screen.findByLabelText('Add a comment');
    fireEvent.change(field, { target: { value: 'Swap the photo, please' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    await screen.findByText('Swap the photo, please');
  });

  it('asks for a new code when the confirmation ran out after the page loaded', async () => {
    const { state } = start('/review#good-token');
    await verify();
    state.decideError = failure(403, 'forbidden', 'otp_required');
    state.verifiedUntil = null;
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await screen.findByText(/Your email confirmation has expired/);
    await screen.findByRole('button', { name: 'Email me a code' });
    expect(screen.queryByText(/can no longer decide this request/)).toBeNull();
  });

  it('drops the expired-confirmation alert once the reviewer confirms again', async () => {
    const { state } = start('/review#good-token');
    await verify();
    state.decideError = failure(403, 'forbidden', 'otp_required');
    state.verifiedUntil = null;
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await screen.findByText(/Your email confirmation has expired/);
    state.decideError = null;
    await verify();
    expect(screen.queryByText(/Your email confirmation has expired/)).toBeNull();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Reject' }).disabled).toBe(false);
  });

  it('gives a consent refusal its own explanation', async () => {
    const { state } = start('/review#good-token');
    await verify();
    state.decideError = failure(403, 'forbidden', 'consent_required');
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await screen.findByText(/a team member has to confirm its settings/);
  });

  it('shows the decision the server holds, without an alert, when a decide answers 409', async () => {
    const { state } = start('/review#good-token');
    await verify();
    state.decideError = failure(409, 'conflict');
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    state.decision = 'approve';
    await screen.findByText('You approved this post.');
    expect(screen.queryByText('This request is already closed or decided.')).toBeNull();
  });

  it('does not call a key held for another request closed', async () => {
    const { state } = start('/review#good-token');
    await verify();
    state.decideError = failure(409, 'idempotency_key_reused');
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    await screen.findByText("Your decision wasn't saved. Try again.");
  });

  it('points no post card at a code step once the link is locked', async () => {
    const { state } = start('/review#good-token');
    state.locked = true;
    await screen.findByText(/Too many wrong codes/);
    await screen.findByText('This link can no longer approve or reject.');
    expect(screen.queryByText(/Confirm your email above/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull();
  });

  it('offers a retry, not the dead-link message, when opening fails for another reason', async () => {
    const { state, router } = start('/review#good-token');
    state.openFailures = 1;
    await screen.findByText(/couldn't be opened right now/);
    expect(screen.queryByText("This review link doesn't work")).toBeNull();
    expect(router.state.location.hash).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByText('Spring sale');
  });

  it('keeps the link open-able after a failed open and a language switch', async () => {
    const { state } = start('/review#good-token');
    state.openFailures = 1;
    await screen.findByText(/couldn't be opened right now/);
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'sk' } });
    await screen.findByText('Spring sale', {}, COLD);
  });

  it('keeps the code and a comment draft across a language switch', async () => {
    start('/review#good-token');
    fireEvent.click(await screen.findByRole('button', { name: 'Email me a code' }));
    fireEvent.change(await screen.findByLabelText('Code from the email'), {
      target: { value: '12345' },
    });
    fireEvent.change(screen.getByLabelText('Add a comment'), { target: { value: 'Half a thou' } });
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'sk' } });
    await screen.findByText('Komentáre');
    expect(screen.getByDisplayValue('12345')).toBeDefined();
    expect(screen.getByDisplayValue('Half a thou')).toBeDefined();
  });

  it('clears a comment draft once it is sent', async () => {
    start('/review#good-token');
    const field = (await screen.findByLabelText('Add a comment')) as HTMLTextAreaElement;
    fireEvent.change(field, { target: { value: 'Swap the photo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    await screen.findByText('Swap the photo', { selector: 'p' });
    await waitFor(() => expect(field.value).toBe(''));
  });

  it('shows the dead-link message when asking for a code finds the link ended', async () => {
    const { state } = start('/review#good-token');
    const ask = await screen.findByRole('button', { name: 'Email me a code' });
    state.cookie = false;
    fireEvent.click(ask);
    await screen.findByText("This review link doesn't work");
  });

  it('shows the dead-link message when a comment finds the link ended', async () => {
    const { state } = start('/review#good-token');
    fireEvent.change(await screen.findByLabelText('Add a comment'), { target: { value: 'Hi' } });
    state.cookie = false;
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    await screen.findByText("This review link doesn't work");
  });

  it.each([
    ['posts', ['review', 'posts']],
    ['comments', ['review', 'comments']],
  ])(
    'shows the dead-link message when reading the %s again finds the link ended',
    async (_, queryKey) => {
      const { state, queryClient } = start('/review#good-token');
      await screen.findByText('Spring sale');
      state.cookie = false;
      await act(() => queryClient.refetchQueries({ queryKey }));
      await screen.findByText("This review link doesn't work");
    },
  );

  it('shows the dead-link message when Try again finds the link ended', async () => {
    const { state } = startFailing('/v1/review/posts');
    const again = await screen.findByRole('button', { name: 'Try again' });
    state.cookie = false;
    fireEvent.click(again);
    await screen.findByText("This review link doesn't work");
  });

  it.each(['posts', 'session'])('loads the page on Try again after the %s failed', async (part) => {
    const { state } = startFailing(`/v1/review/${part}`);
    const again = await screen.findByRole('button', { name: 'Try again' });
    state.failing = null;
    fireEvent.click(again);
    await screen.findByText('Spring sale');
  });

  it.each(['session', 'posts'])(
    'keeps the posts when the %s could not be read again',
    async (part) => {
      const { state, queryClient } = startFailing('');
      await screen.findByText('Spring sale');
      state.failing = `/v1/review/${part}`;
      await refetch(queryClient, part);
      await expect(
        waitFor(() => expect(screen.queryByText('Spring sale')).toBeNull(), { timeout: 200 }),
      ).rejects.toThrow();
    },
  );

  it('asks for the session again only when a read was refused', async () => {
    const { state, queryClient, calls } = startFailing('');
    await screen.findByText('Spring sale');
    state.failing = '/v1/review/posts';
    await refetch(queryClient, 'posts');
    expect(calls.filter((call) => call === 'GET /v1/review/session')).toHaveLength(1);
  });

  it('asks for the session once when several reads find the link ended together', async () => {
    const { state, queryClient, calls } = start('/review#good-token');
    await screen.findByText('Spring sale');
    await screen.findByText('No comments yet.');
    state.cookie = false;
    await act(() =>
      Promise.all(['posts', 'comments'].map((part) => refetch(queryClient, part))).then(() => {}),
    );
    await screen.findByText("This review link doesn't work");
    expect(calls.filter((call) => call === 'GET /v1/review/session')).toHaveLength(2);
  });

  it('keeps saying that the link has ended when the next read fails for another reason', async () => {
    const { state, queryClient } = startFailing('');
    await screen.findByText('Spring sale');
    state.cookie = false;
    await refetch(queryClient, 'session');
    await screen.findByText("This review link doesn't work");
    expect(screen.queryByText(/these posts are shared with you until/)).toBeNull();
    state.cookie = true;
    state.failing = '/v1/review/session';
    await refetch(queryClient, 'session');
    await expect(screen.findByText('Spring sale', {}, { timeout: 200 })).rejects.toThrow();
    expect(screen.getByText("This review link doesn't work")).toBeDefined();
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
    state.openAnswers = promise;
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

  it('offers to read the comments again beside those on screen', async () => {
    const { state, queryClient } = startFailing('');
    fireEvent.change(await screen.findByLabelText('Add a comment'), { target: { value: 'Hi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    await screen.findByText('Hi', { selector: 'p' });
    state.failing = '/v1/review/posts/pst_1/comments';
    await refetch(queryClient, 'comments');
    await screen.findByRole('button', { name: 'Try again' });
    expect(screen.getByText('Hi', { selector: 'p' })).toBeDefined();
  });

  it('reads the comments and the posts on Try again after the comments failed', async () => {
    const { state } = startFailing('/v1/review/posts/pst_1/comments');
    const again = await screen.findByRole('button', { name: 'Try again' });
    const reads = state.reads;
    state.failing = null;
    fireEvent.click(again);
    await screen.findByText('No comments yet.');
    await waitFor(() => expect(state.reads).toBe(reads + 1));
  });

  it.each([
    [403, 'forbidden', 'not_in_review_set', /no longer part of this link/],
    [403, 'forbidden', 'not_commenter', /doesn't allow comments/],
    [404, 'not_found', undefined, /no longer exists/],
    [422, 'unprocessable', undefined, /was deleted/],
    [429, 'rate_limited', undefined, /Too many comments/],
    [500, 'internal', undefined, /wasn't sent\. Try again/],
  ] as const)('explains a comment refused with %s %s %s', async (status, code, detail, text) => {
    const { state } = start('/review#good-token');
    state.commentError = failure(status, code, detail);
    fireEvent.change(await screen.findByLabelText('Add a comment'), { target: { value: 'Hi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send comment' }));
    await screen.findByText(text);
  });
});
