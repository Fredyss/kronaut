// @vitest-environment happy-dom
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  choosePassword,
  NAME_PROBLEM,
  nameWorkspace,
  open,
  PASSWORD,
  refusal,
  type Server,
} from './testing.tsx';

// happy-dom's localStorage keeps the first method it sees, so spies need a fresh Storage.
beforeEach(() => {
  vi.stubGlobal('localStorage', new Storage());
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('while the account is being made, and when that fails', () => {
  it('does not ask again when the person goes back before the next page is there', async () => {
    const late = Promise.withResolvers<void>();
    const { router, sent } = open('/', { after: 'ready', signedIn: late.promise });
    await nameWorkspace();
    await choosePassword();
    await waitFor(() => expect(router.state.location.pathname).toBe('/second-factor'));
    act(() => router.history.back());
    await screen.findByText('Loading…');
    expect(screen.queryByLabelText('Name your workspace')).toBeNull();
    late.resolve();
    await screen.findByRole('heading', { name: 'Your account is ready' });
    expect(sent).toHaveLength(1);
  });

  async function leaveWhileSaving(answer?: () => Response) {
    const late = Promise.withResolvers<void>();
    const opened = open('/', { saved: late.promise, ...(answer === undefined ? {} : { answer }) });
    await nameWorkspace();
    await choosePassword();
    await screen.findByRole('button', { name: 'Creating your account…' });
    act(() => opened.router.history.back());
    await screen.findByText('Loading…');
    return { ...opened, late };
  }

  it.each([
    ['new', 'Create my account'],
    ['no_password', 'Save and continue'],
  ] as const)('sends one request when the button is pressed twice, for %s', async (state, name) => {
    const { sent } = open('/', { state });
    if (state === 'new') await nameWorkspace();
    await screen.findByLabelText('Password');
    const button = screen.getByRole('button', { name });
    await choosePassword(PASSWORD, PASSWORD, name);
    fireEvent.click(button);
    await screen.findByRole('heading', { name: 'Your account is ready' });
    expect(sent).toHaveLength(1);
  });

  it('sends again when the button is pressed after an attempt that failed', async () => {
    const { sent } = open('/', { answer: refusal('internal', 500) });
    await nameWorkspace();
    for (const attempts of [1, 2, 3]) {
      await choosePassword();
      await screen.findByRole('button', { name: 'Create my account' });
      await screen.findByRole('alert');
      expect(sent).toHaveLength(attempts);
    }
  });

  async function comeBack(answer?: () => Response, server: Partial<Server> = {}) {
    const late = Promise.withResolvers<void>();
    const given = answer === undefined ? {} : { answer };
    const left = { ...open('/', { saved: late.promise, ...given, ...server }), late };
    const isNew = server.state !== 'no_password';
    if (isNew) await nameWorkspace();
    await choosePassword(PASSWORD, PASSWORD, isNew ? 'Create my account' : 'Save and continue');
    await waitFor(() => expect(left.sent).toHaveLength(1));
    await act(() => left.router.navigate({ to: '/login', search: { reason: 'has_account' } }));
    await screen.findByRole('heading', { name: 'Sign in' });
    await act(() => left.router.navigate({ to: '/sign-up' }));
    await screen.findByText('Loading…');
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.getByText('Loading…')).toBeDefined();
    return left;
  }

  it('waits for the attempt when the person leaves the page and comes back', async () => {
    const page = Promise.withResolvers<void>();
    const { sent, late } = await comeBack(undefined, { signedIn: page.promise });
    late.resolve();
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
    expect(screen.getByText('Loading…')).toBeDefined();
    page.resolve();
    await screen.findByRole('heading', { name: 'Your account is ready' });
    expect(sent).toHaveLength(1);
  });

  it.each([
    ['new', 'Name your workspace', () => nameWorkspace()],
    ['no_password', 'Password', () => choosePassword(PASSWORD, 'x', 'Save and continue')],
  ] as const)(
    'says once that the attempt failed when the person came back, for %s',
    async (state, field, submit) => {
      const { late } = await comeBack(refusal('internal', 500), { state });
      late.resolve();
      expect((await screen.findByRole('alert')).textContent).toBe(
        'Something went wrong. Try again.',
      );
      expect(document.activeElement).toBe(screen.getByLabelText(field));
      await submit();
      await waitFor(() =>
        expect(screen.queryByText('Something went wrong. Try again.')).toBeNull(),
      );
    },
  );

  it('stays on the page when the name of an attempt before leaving is refused', async () => {
    const details = [{ path: 'workspace', code: 'name_invalid' }];
    const saved = Promise.withResolvers<void>();
    const { router } = open('/', {
      saved: saved.promise,
      answer: refusal('unprocessable', 422, details),
    });
    await nameWorkspace();
    await choosePassword();
    await screen.findByRole('button', { name: 'Creating your account…' });
    await act(() => router.navigate({ to: '/login', search: { reason: 'has_account' } }));
    await act(() => router.navigate({ to: '/sign-up' }));
    await screen.findByText('Loading…');
    saved.resolve();
    await screen.findByLabelText('Name your workspace');
    expect(router.state.location.pathname).toBe('/sign-up');
  });

  it('goes on when the person left for the sign-in form and the account is there', async () => {
    const page = Promise.withResolvers<void>();
    const { router, sent } = open('/', { signedIn: page.promise });
    await nameWorkspace();
    await choosePassword();
    await waitFor(() => expect(router.state.location.pathname).toBe('/second-factor'));
    expect(sent).toHaveLength(1);
    void router.navigate({ to: '/login', search: { reason: 'has_account' } });
    await waitFor(() => expect(router.state.location.pathname).toBe('/second-factor'));
    page.resolve();
    await screen.findByRole('heading', { name: 'Your account is ready' });
  });

  it('puts the focus back into the form when the server refuses, but not away from a field', async () => {
    const answers = [Promise.withResolvers<void>(), Promise.withResolvers<void>()];
    const waits = answers.map(({ promise }) => promise);
    open('/', { answer: refusal('internal', 500), saved: waits });
    await nameWorkspace();
    await choosePassword();
    await screen.findByRole('button', { name: 'Creating your account…' });
    (document.activeElement as HTMLElement).blur();
    answers[0]?.resolve();
    await screen.findByRole('alert');
    expect(document.activeElement).toBe(screen.getByLabelText('Password'));
    await choosePassword();
    await screen.findByRole('button', { name: 'Creating your account…' });
    screen.getByLabelText('Repeat the password').focus();
    answers[1]?.resolve();
    await screen.findByRole('button', { name: 'Create my account' });
    expect(document.activeElement).toBe(screen.getByLabelText('Repeat the password'));
  });

  it('shows the same attempt when going back and forward while the account is being made', async () => {
    const { router, sent, late } = await leaveWhileSaving();
    expect(screen.queryByLabelText('Name your workspace')).toBeNull();
    act(() => router.history.forward());
    const button = await screen.findByRole('button', { name: 'Creating your account…' });
    expect(button.hasAttribute('disabled')).toBe(true);
    late.resolve();
    await screen.findByRole('heading', { name: 'Your account is ready' });
    expect(sent).toHaveLength(1);
  });

  it('stays on the first step when the name is refused after going back', async () => {
    const answer = refusal('validation_failed', 400, [{ path: 'workspace', code: 'too_big' }]);
    const { router, late } = await leaveWhileSaving(answer);
    late.resolve();
    expect((await screen.findByRole('alert')).textContent).toBe(NAME_PROBLEM);
    expect(document.activeElement).toBe(screen.getByLabelText('Name your workspace'));
    expect(router.state.location.pathname).toBe('/sign-up');
    await nameWorkspace('Ada');
    await screen.findByLabelText('Password');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says on the first step why an attempt failed after going back, once', async () => {
    const { late } = await leaveWhileSaving(refusal('internal', 500));
    late.resolve();
    await screen.findByRole('alert');
    expect(document.activeElement).toBe(screen.getByLabelText('Name your workspace'));
    await nameWorkspace();
    await screen.findByLabelText('Password');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('does not repeat on the password step what the first step said after going back', async () => {
    const { router, late } = await leaveWhileSaving(refusal('internal', 500));
    late.resolve();
    await screen.findByRole('alert');
    act(() => router.history.forward());
    await screen.findByLabelText('Password');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows no problem of the attempt before when only the password is missing now', async () => {
    open('/', { answer: refusal('conflict', 409), after: 'no_password' });
    await nameWorkspace();
    await choosePassword();
    await screen.findByRole('button', { name: 'Save and continue' });
    expect(document.activeElement).toBe(screen.getByLabelText('Password'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('does not repeat a problem already read after going back in the browser', async () => {
    const { router } = open('/', { answer: refusal('internal', 500) });
    await nameWorkspace();
    await choosePassword();
    await screen.findByRole('alert');
    act(() => router.history.back());
    await screen.findByLabelText('Name your workspace');
    expect(screen.queryByRole('alert')).toBeNull();
    await nameWorkspace();
    await screen.findByLabelText('Password');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('asks for a name when the account that only needed a password is gone', async () => {
    const details = [{ path: 'workspace', code: 'name_invalid' }];
    const answer = refusal('unprocessable', 422, details);
    open('/', { state: 'no_password', after: 'new', answer });
    await choosePassword(PASSWORD, PASSWORD, 'Save and continue');
    const field = await screen.findByLabelText('Name your workspace');
    expect(screen.getByRole('alert').textContent).toBe(NAME_PROBLEM);
    expect(document.activeElement).toBe(field);
  });

  it('asks for a name when that account was made and is gone after the person named a workspace', async () => {
    const refusals = [
      refusal('conflict', 409),
      refusal('unprocessable', 422, [{ path: 'workspace', code: 'name_invalid' }]),
    ];
    const answer = () => (refusals.shift() ?? refusal('internal', 500))();
    open('/', { answer, after: ['no_password', 'new'] });
    await nameWorkspace();
    await choosePassword();
    await screen.findByRole('button', { name: 'Save and continue' });
    await choosePassword(PASSWORD, PASSWORD, 'Save and continue');
    const field = await screen.findByLabelText('Name your workspace');
    expect(screen.getByRole('alert').textContent).toBe(NAME_PROBLEM);
    expect(document.activeElement).toBe(field);
  });

  it('keeps saying why when the server still asks only for a password', async () => {
    const details = [{ path: 'workspace', code: 'name_invalid' }];
    open('/', { state: 'no_password', answer: refusal('unprocessable', 422, details) });
    await choosePassword(PASSWORD, PASSWORD, 'Save and continue');
    await screen.findByRole('alert');
  });

  it.each(['/sign-up/', '/Sign-Up'])(
    'goes back to the first step when opened as %s',
    async (path) => {
      open(path);
      await nameWorkspace();
      fireEvent.click(await screen.findByRole('button', { name: 'Back' }));
      await screen.findByLabelText('Name your workspace');
    },
  );

  it('says so when the next page fails to load, and offers to load it again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const reload = vi.spyOn(window.location, 'reload').mockImplementation(() => undefined);
    const failed = Promise.reject(new Error('no network'));
    failed.catch(() => undefined);
    open('/', { signedIn: failed });
    await nameWorkspace();
    await choosePassword();
    const alert = await screen.findByRole('alert', undefined, { timeout: 4500 });
    expect(alert.textContent).toContain("This page couldn't be loaded.");
    fireEvent.click(screen.getByRole('button', { name: 'Load it again' }));
    expect(reload).toHaveBeenCalledOnce();
  });
});
