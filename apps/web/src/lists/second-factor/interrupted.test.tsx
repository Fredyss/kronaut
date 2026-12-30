// @vitest-environment happy-dom
import { startAuthentication } from '@simplewebauthn/browser';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadLocale } from '../../base/locale/i18n.ts';
import { isBusy } from '../../base/ui/use-stay.ts';
import {
  APP,
  alertText,
  BOTH,
  CODES,
  changePassword,
  click,
  failure,
  KEY,
  meIn,
  NONE,
  never,
  openPage,
  PHONE,
  proveByHand,
  RIGHT,
  removePhone,
  SIGNED,
  withPasskeyBrowser,
} from './testing.tsx';

const { cancelCeremony } = vi.hoisted(() => ({ cancelCeremony: vi.fn() }));

vi.mock('@simplewebauthn/browser', () => ({
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
  WebAuthnAbortService: { cancelCeremony },
}));

withPasskeyBrowser();
beforeEach(() => loadLocale('sk'));

const EXPIRED = 'Your session has expired. Sign in again.';
const button = (name: string, within_: HTMLElement = document.body) =>
  within(within_).getByRole('button', { name }) as HTMLButtonElement;

describe('a session that ends (AUTH-07)', () => {
  it('leaves unsaved codes on the screen, and asks to sign in after they are saved', async () => {
    const { history, become, askAgain } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: { 'passkeys/pky_1/remove': () => Response.json({ recoveryCodes: CODES }) },
    });
    await removePhone();
    await screen.findByText(CODES[9] ?? '');
    become(null);
    await act(askAgain);
    expect(history.location.pathname).toBe('/settings/account');
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    await act(askAgain);
    expect(screen.getByText(CODES[9] ?? '')).toBeTruthy();
    await click('Done');
    expect(await screen.findByText(EXPIRED, undefined, { timeout: 3000 })).toBeTruthy();
  });

  it('is asked again after a change, because the answer can bring a new cookie', async () => {
    const held = Promise.withResolvers<Response>();
    const { history, sent, become, askAgain } = openPage('/second-factor?add=passkey', {
      ...{ factor: { ...NONE, ...RIGHT }, replies: { passkeys: () => held.promise } },
    });
    await click('Create the passkey');
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys'));
    become(null);
    await act(askAgain);
    expect(history.location.pathname).toBe('/second-factor');
    become(KEY);
    held.resolve(Response.json({ id: 'pky_1', recoveryCodes: CODES }));
    await screen.findByText(CODES[9] ?? '');
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    await click('Done');
    await screen.findByRole('button', { name: 'Ada' });
    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(history.location.pathname).toBe('/');
  });

  it('lets the person sign out with saved codes on the screen', async () => {
    const { history, become } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: {
        'passkeys/pky_1/remove': () => Response.json({ recoveryCodes: CODES }),
        logout: () => failure(401, 'unauthenticated'),
      },
    });
    await removePhone();
    await screen.findByText(CODES[9] ?? '');
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    become(null);
    await click('Ada');
    await click('Sign out');
    await waitFor(() => expect(history.location.pathname).toBe('/login'), { timeout: 3000 });
  });

  it.each([
    ['a new name', '/settings/account', 'passkeys/pky_1', 'Rename Phone', 'Rename'],
    ['a proof by passkey', '/settings/account', 'passkey-proof/options', 'Rename Phone', 'Rename'],
    ['a proof', '/second-factor?add=passkey', 'passkeys/options', null, 'Continue'],
    ['the start of an app', '/second-factor?add=app', 'totp/start', null, 'Continue'],
  ])('is asked again before a refusal of %s ends it', async (...given) => {
    const [, path, refused, row, submit] = given;
    const { history } = openPage(path, {
      ...{ factor: KEY, items: [PHONE] },
      replies: { [refused]: () => failure(401, 'unauthenticated') },
    });
    if (row !== null) await click(row);
    await click(submit);
    expect(await alertText()).toBe("That didn't go through. Try again.");
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(history.location.pathname).toBe(path.replace(/\?.*/, ''));
  });

  it.each([
    ['a removal', '/settings/account', BOTH, removePhone],
    [
      'a first passkey',
      '/second-factor?add=passkey',
      { ...NONE, ...RIGHT },
      () => click('Create the passkey'),
    ],
    ['a new password', '/settings/account', { ...NONE, needed: false }, changePassword],
  ])('is not claimed when only this request was refused, for %s', async (...given) => {
    const [, path, factor, change] = given;
    const refuse = async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      return failure(401, 'unauthenticated');
    };
    const { history } = openPage(path, {
      ...{ factor, items: [PHONE] },
      replies: {
        ...{ 'passkeys/pky_1/remove': refuse, 'password/change': refuse, passkeys: refuse },
      },
    });
    await change();
    expect(await screen.findByText("That didn't go through. Try again.")).toBeTruthy();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(history.location.pathname).toBe(path.replace(/\?.*/, ''));
  });
});

describe('a second change in the same tab (AUTH-07)', () => {
  it("can't start before the answer to the first is there", async () => {
    openPage('/settings/account', {
      ...{ factor: { ...APP, needed: false }, items: [PHONE] },
      replies: { 'recovery-codes': never },
    });
    await click('Make new codes');
    await proveByHand();
    await click('Remove Phone');
    const forms = screen.getAllByRole('button', { name: 'Cancel' }).map((one) => {
      const form = one.closest('form');
      if (form === null) throw new Error('no form');
      return form;
    });
    expect(forms).toHaveLength(2);
    for (const form of forms) {
      const inputs = form.querySelectorAll('input');
      for (const input of inputs) fireEvent.change(input, { target: { value: '123456' } });
    }
    expect(button('Remove').disabled).toBe(false);
    await click('Make new codes');
    await waitFor(() => expect(button('Remove').disabled).toBe(true));
    await changePassword();
    const filled = screen.getByRole('region', { name: 'Password' }).querySelectorAll('input');
    expect(filled).toHaveLength(4);
    for (const input of filled) {
      if (input.value === '') fireEvent.change(input, { target: { value: '123456' } });
    }
    const save = within(screen.getByRole('region', { name: 'Password' }));
    expect(save.getByRole<HTMLButtonElement>('button', { name: 'Save' }).disabled).toBe(true);
  });

  it("isn't sent when its passkey comes while the first is on its way, and says so", async () => {
    const device = Promise.withResolvers<never>();
    const { sent } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE, { ...PHONE, id: 'pky_3', name: 'Laptop' }] },
      replies: { 'passkeys/pky_1/remove': never },
    });
    vi.mocked(startAuthentication).mockReturnValueOnce(device.promise);
    await click('Remove Laptop');
    await click('Remove');
    await waitFor(() => expect(startAuthentication).toHaveBeenCalledOnce());
    await click('Remove Phone');
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove' })[0] as HTMLElement);
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys/pky_1/remove'));
    await act(async () => device.resolve({ ...SIGNED, clientExtensionResults: {} } as never));
    expect(await screen.findByText(/^Wait a moment, your change is still/)).toBeTruthy();
    expect(sent.at(-1)?.path).toBe('passkeys/pky_1/remove');
  });

  it('keeps the page also when the answer to a new name closes its form', async () => {
    const rename = Promise.withResolvers<Response>();
    const remove = Promise.withResolvers<Response>();
    const { history, sent } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: {
        'passkeys/pky_1': () => rename.promise,
        'passkeys/pky_1/remove': () => remove.promise,
      },
    });
    await click('Rename Phone');
    await click('Rename');
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys/pky_1'));
    await click('Cancel');
    await removePhone();
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys/pky_1/remove'));
    rename.resolve(new Response(null, { status: 204 }));
    await screen.findByText('Passkey renamed');
    expect(button('Remove')).toBeTruthy();
    await act(async () => history.push('/'));
    expect(history.location.pathname).toBe('/settings/account');
    remove.resolve(Response.json({ recoveryCodes: CODES }));
    expect(await screen.findByText(CODES[9] ?? '')).toBeTruthy();
  });

  it("can't start while the person is signing out, for a while at most", async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'], shouldAdvanceTime: true });
    openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE], replies: { logout: never } },
    });
    await click('Remove Phone');
    await click('Ada');
    await click('Sign out');
    const remove = () => button('Remove').getAttribute('aria-disabled');
    await waitFor(() => expect(remove()).toBe('true'));
    expect(button('Cancel').disabled).toBe(false);
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    vi.useRealTimers();
    expect(await screen.findByText("Signing out didn't work. Try again.")).toBeTruthy();
    expect(remove()).toBe('false');
  });

  it('lets the person close the password form while signing out hangs', async () => {
    openPage('/settings/account', {
      ...{ factor: { ...NONE, needed: false }, replies: { logout: never } },
    });
    await click('Change password');
    await click('Ada');
    await click('Sign out');
    const card = screen.getByRole('region', { name: 'Password' });
    await waitFor(() => expect(isBusy()).toBe(true));
    await act(async () => undefined);
    expect(button('Cancel', card).disabled).toBe(false);
    await click('Cancel');
    expect(within(card).queryByRole('button', { name: 'Save' })).toBeNull();
  });

  it('keeps its form beside unsaved codes, so that its lost answer is said', async () => {
    const held = Promise.withResolvers<Response>();
    openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: {
        'passkeys/pky_1/remove': () => Response.json({ recoveryCodes: CODES }),
        'password/change': () => held.promise,
      },
    });
    await removePhone();
    await screen.findByText(CODES[9] ?? '');
    const card = await changePassword();
    await waitFor(() => expect(button('Cancel', card).disabled).toBe(true));
    await click('Ada');
    await click('Sign out');
    expect(await screen.findByText(/^Your new recovery codes aren't saved yet/)).toBeTruthy();
    held.resolve(failure(502, 'internal'));
    expect(await within(card).findByText(/^Kronaut couldn't confirm the change/)).toBeTruthy();
  });
});

describe('a late answer (AUTH-07)', () => {
  const confirmed = () => Response.json({ recoveryCodes: CODES });
  const started = { setup: 'setup', secret: 'SECRET', uri: 'otpauth://totp/x' };
  const start = () => Response.json(started);

  it.each([
    ['the start of an app', 'app', 'totp/start', () => start()],
    [
      'a refused passkey',
      'passkey',
      'passkeys/options',
      () => failure(422, 'unprocessable', 'body', 'proof_needed'),
    ],
  ])("can't take new codes off the screen: %s", async (_what, first, path, answer) => {
    const late = Promise.withResolvers<Response>();
    const { history, sent } = openPage(`/second-factor?add=${first}`, {
      factor: { ...NONE, ...RIGHT },
      replies: {
        'totp/start': start,
        'totp/confirm': confirmed,
        passkeys: confirmed,
        [path]: () => late.promise,
      },
    });
    await click(first === 'app' ? 'Continue' : 'Create the passkey');
    await waitFor(() => expect(sent.at(-1)?.path).toBe(path));
    act(() => history.push(`/second-factor?add=${first === 'app' ? 'passkey' : 'app'}`));
    if (first === 'app') await click('Create the passkey');
    else {
      await click('Continue');
      const code = await screen.findByLabelText('Authenticator code');
      fireEvent.change(code, { target: { value: '123456' } });
      await click('Turn on');
    }
    await screen.findByText(CODES[9] ?? '');
    await act(async () => late.resolve(answer()));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.getByText(CODES[9] ?? '')).toBeTruthy();
  });
});

const UNSURE_SK = /^Túto zmenu nevieme potvrdiť/;

async function pick(locale: string, title: string): Promise<void> {
  const language = (await screen.findByRole('combobox', {
    name: /^(Language|Jazyk)$/,
  })) as HTMLSelectElement;
  await waitFor(() => expect(language.disabled).toBe(false));
  fireEvent.change(language, { target: { value: locale } });
  await screen.findByRole('heading', { name: title, level: 2 }, { timeout: 3000 });
}

describe('the text about a lost answer (AUTH-07)', () => {
  const lost = () => failure(502, 'internal');

  it.each([
    ['a removal', '/settings/account', BOTH, removePhone, /^Kronaut couldn't confirm this/],
    [
      'a first passkey',
      '/second-factor?add=passkey',
      { ...NONE, ...RIGHT },
      () => click('Create the passkey'),
      /^Kronaut couldn't confirm that the passkey/,
    ],
    [
      'a new password',
      '/settings/account',
      { ...NONE, needed: false },
      changePassword,
      /^Kronaut couldn't confirm the change/,
    ],
  ])('stays when a language from another tab arrives, after %s', async (...given) => {
    const [, path, factor, change, text] = given;
    let isSlovak = false;
    const answer = () => {
      isSlovak = true;
      return lost();
    };
    const { askAgain } = openPage(path, {
      ...{ factor, items: [PHONE], me: () => (isSlovak ? meIn('sk', factor) : undefined) },
      replies: {
        ...{ 'passkeys/pky_1/remove': answer, 'password/change': answer, passkeys: answer },
      },
    });
    await change();
    expect(await screen.findByText(text)).toBeTruthy();
    await act(askAgain);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.getByText(text)).toBeTruthy();
  });

  it.each([
    ['codes', () => Response.json({ recoveryCodes: CODES }), CODES[9] ?? ''],
    ['the text', lost, /^Kronaut couldn't confirm this/],
  ])('comes before a language that waits already: %s', async (_what, answer, text) => {
    const held = Promise.withResolvers<Response>();
    let isSlovak = false;
    const { askAgain, sent } = openPage('/settings/account', {
      ...{ factor: APP, me: () => (isSlovak ? meIn('sk', APP) : undefined) },
      replies: { 'recovery-codes': () => held.promise },
    });
    await click('Make new codes');
    await proveByHand();
    await click('Make new codes');
    await waitFor(() => expect(sent.at(-1)?.path).toBe('recovery-codes'));
    isSlovak = true;
    await act(askAgain);
    held.resolve(answer());
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.getByText(text)).toBeTruthy();
  });

  it('gives way to a language that the person picks here', async () => {
    openPage('/settings/account', {
      ...{
        factor: BOTH,
        items: [PHONE],
        replies: { 'passkeys/pky_1/remove': lost, '/v1/me': never },
      },
    });
    await removePhone();
    await screen.findByText(/^Kronaut couldn't confirm this/);
    // Its texts aren't loaded yet.
    await pick('cs', 'Účet');
    expect(document.documentElement.lang).toBe('cs');
  });

  it('stays when the language that was picked here before comes back from another tab', async () => {
    let theirs = 'en';
    const { askAgain } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE], me: () => meIn(theirs, BOTH) },
      replies: {
        '/v1/me': () => {
          theirs = 'sk';
          return meIn('sk', BOTH);
        },
        'passkeys/pky_1/remove': lost,
      },
    });
    await pick('sk', 'Účet');
    for (const [locale, title] of [
      ['en', 'Account'],
      ['sk', 'Účet'],
      ['en', 'Account'],
    ] as const) {
      theirs = locale;
      await act(askAgain);
      await screen.findByRole('heading', { name: title, level: 2 });
    }
    await removePhone();
    await screen.findByText(/^Kronaut couldn't confirm this/);
    theirs = 'sk';
    await act(askAgain);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.getByText(/^Kronaut couldn't confirm this/)).toBeTruthy();
  });

  it('stays when the language before the picked one comes back from another tab', async () => {
    let theirs = 'sk';
    const { askAgain } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE], me: () => meIn(theirs, BOTH) },
      replies: {
        '/v1/me': () => {
          theirs = 'en';
          return meIn('en', BOTH);
        },
        'passkeys/pky_1/remove': lost,
      },
    });
    await screen.findByRole('heading', { name: 'Účet', level: 2 });
    await pick('en', 'Account');
    await removePhone();
    await screen.findByText(/^Kronaut couldn't confirm this/);
    theirs = 'sk';
    await act(askAgain);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.getByText(/^Kronaut couldn't confirm this/)).toBeTruthy();
  });

  it.each([
    ['before', ['language', 'removal']],
    ['after', ['removal', 'language']],
  ])(
    'stays when a picked language could not be saved, %s the answer got lost',
    async (...given) => {
      const [, order] = given;
      const answers = {
        language: Promise.withResolvers<Response>(),
        removal: Promise.withResolvers<Response>(),
      };
      const { sent } = openPage('/settings/account', {
        ...{ factor: BOTH, items: [PHONE] },
        replies: {
          '/v1/me': () => answers.language.promise,
          'passkeys/pky_1/remove': () => answers.removal.promise,
        },
      });
      await pick('sk', 'Účet');
      await click('Odstrániť Phone');
      await click('Odstrániť');
      await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys/pky_1/remove'));
      for (const which of order) {
        answers[which as keyof typeof answers].resolve(lost());
        const said = which === 'language' ? 'Jazyk sa neuložil. Skúste to znova.' : UNSURE_SK;
        expect(await screen.findByText(said)).toBeTruthy();
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(screen.getByText(UNSURE_SK)).toBeTruthy();
    },
  );
});
