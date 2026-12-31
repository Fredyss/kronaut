// @vitest-environment happy-dom
import { startAuthentication } from '@simplewebauthn/browser';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadLocale } from '../../base/locale/i18n.ts';
import {
  BOTH,
  CODES,
  click,
  failure,
  meIn,
  never,
  openPage,
  PHONE,
  reload,
  withPasskeyBrowser,
} from './testing.tsx';

vi.mock('@simplewebauthn/browser', () => ({
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
  WebAuthnAbortService: { cancelCeremony: vi.fn() },
}));

withPasskeyBrowser();
beforeEach(() => loadLocale('sk'));

const lost = () => failure(502, 'internal');
const codes = () => Response.json({ recoveryCodes: CODES });
const UNSURE = /^(Kronaut couldn't confirm this change|Túto zmenu nevieme potvrdiť)/;
const PASSWORD_UNSURE = /^(Kronaut couldn't confirm the change|Zmenu nevieme potvrdiť)/;
const OPEN_PASSWORD = /^(Change password|Zmeniť heslo)$/;
const SAVE_PASSWORD = /^(Save with a passkey|Uložiť s prístupovým kľúčom)$/;
const SAVED_CODES = /^(I saved them|Mám ich uložené)$/;
const PASSWORD_FIELDS = [
  /^(New password|Nové heslo)$/,
  /^(Repeat new password|Zopakujte nové heslo)$/,
];

const passwordCard = () => screen.findByRole('region', { name: /^(Password|Heslo)$/ });

async function removePhone(): Promise<void> {
  await click(/^(Remove|Odstrániť) Phone$/);
  await click(/^(Remove|Odstrániť)$/);
}

async function savePassword(): Promise<void> {
  await click(OPEN_PASSWORD);
  for (const label of PASSWORD_FIELDS) {
    fireEvent.change(screen.getByLabelText(label), { target: { value: 'a much longer secret' } });
  }
  await click(SAVE_PASSWORD);
}

interface State {
  readonly answers?: Readonly<Record<string, () => Response | Promise<Response>>>;
  readonly begin: () => Promise<void>;
  // What has to be on the page still, also after the language has come.
  readonly shown: () => Promise<HTMLElement>;
  readonly keepsPage?: boolean;
}

const STATES: Readonly<Record<string, State>> = {
  'every form closed': {
    begin: async () => undefined,
    shown: () => screen.findByRole('button', { name: OPEN_PASSWORD }),
  },
  'an open form': {
    begin: () => click(OPEN_PASSWORD),
    shown: () => screen.findByLabelText(PASSWORD_FIELDS[0] as RegExp),
  },
  'a passkey that is asked for': {
    begin: async () => {
      vi.mocked(startAuthentication).mockReturnValueOnce(new Promise(() => undefined));
      await savePassword();
      await waitFor(() => expect(startAuthentication).toHaveBeenCalled());
    },
    shown: () => screen.findByLabelText(PASSWORD_FIELDS[0] as RegExp),
  },
  'a change on its way': {
    answers: { 'passkeys/pky_1/remove': never },
    begin: removePhone,
    shown: () => screen.findByText('Phone'),
    keepsPage: true,
  },
  'unsaved codes': {
    answers: { 'passkeys/pky_1/remove': codes },
    begin: removePhone,
    shown: () => screen.findByText(CODES[9] ?? ''),
    keepsPage: true,
  },
  'saved codes': {
    answers: { 'passkeys/pky_1/remove': codes },
    begin: async () => {
      await removePhone();
      fireEvent.click(await screen.findByRole('checkbox', { name: SAVED_CODES }));
    },
    shown: () => screen.findByText(CODES[9] ?? ''),
  },
  'a lost removal': {
    answers: { 'passkeys/pky_1/remove': lost },
    begin: removePhone,
    shown: () => screen.findByText(UNSURE),
  },
  'a lost password': {
    answers: { 'password/change': lost },
    begin: savePassword,
    shown: () => screen.findByText(PASSWORD_UNSURE),
  },
};

function mount(
  answers: State['answers'],
  saving: () => Response | Promise<Response>,
  path = '/settings/account',
) {
  let theirs = 'en';
  const page = openPage(path, {
    ...{ factor: BOTH, items: [PHONE], me: () => meIn(theirs, BOTH) },
    replies: { ...answers, '/v1/me': saving },
  });
  const fromAnotherTab = async (locale: string) => {
    theirs = locale;
    await act(page.askAgain);
    await new Promise((resolve) => setTimeout(resolve, 50));
  };
  return { ...page, fromAnotherTab };
}

async function pick(locale: string): Promise<void> {
  const language = await screen.findByLabelText<HTMLSelectElement>(/^(Language|Jazyk)$/);
  await waitFor(() => expect(language.disabled).toBe(false));
  fireEvent.change(language, { target: { value: locale } });
  await waitFor(() => expect(document.documentElement.lang).toBe(locale), { timeout: 3000 });
}

const NOT_SAVED = 'Jazyk sa neuložil. Skúste to znova.';

describe.each(Object.entries(STATES))('a language beside %s (AUTH-07)', (_name, state) => {
  const comesWithNextPage = async (
    history: ReturnType<typeof openPage>['history'],
    locale: string,
  ) => {
    act(() => history.push('/settings/approvals'));
    if (state.keepsPage === true) {
      expect(history.location.pathname).toBe('/settings/account');
      return;
    }
    await waitFor(() => expect(document.documentElement.lang).toBe(locale));
  };

  it('comes from another tab only with the next page', async () => {
    const { history, fromAnotherTab } = mount(state.answers, never);
    await state.begin();
    const shown = await state.shown();
    await fromAnotherTab('sk');
    await fromAnotherTab('cs');
    await fromAnotherTab('sk');
    expect(shown.isConnected).toBe(true);
    expect(document.documentElement.lang).toBe('en');
    await comesWithNextPage(history, 'sk');
  });

  it.each([
    ['is saved', () => meIn('sk', BOTH), 'sk'],
    ['could not be saved', lost, 'en'],
  ])('that was picked before and %s only now changes nothing here', async (...given) => {
    const [, answer, next] = given;
    const saving = Promise.withResolvers<Response>();
    const { history, fromAnotherTab } = mount(state.answers, () => saving.promise);
    await pick('sk');
    await state.begin();
    const shown = await state.shown();
    saving.resolve(answer());
    if (next === 'en') await screen.findByText(NOT_SAVED);
    await fromAnotherTab(next);
    expect(shown.isConnected).toBe(true);
    expect(document.documentElement.lang).toBe('sk');
    await comesWithNextPage(history, next);
  });

  it('that could not be saved before it changes nothing either', async () => {
    const { history } = mount(state.answers, lost);
    await pick('sk');
    await screen.findByText(NOT_SAVED);
    await state.begin();
    const shown = await state.shown();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(shown.isConnected).toBe(true);
    expect(document.documentElement.lang).toBe('sk');
    await comesWithNextPage(history, 'en');
  });
});

describe('a language beside a change that a reload interrupted (AUTH-07)', () => {
  const interrupt = async (path: string, begin: () => Promise<void>) => {
    const { sent } = mount({ [path]: never }, never);
    await begin();
    await waitFor(() => expect(sent.at(-1)?.path).toBe(path));
    await reload();
  };

  it('keeps the text when it is picked, and the next press works when it could not be saved', async () => {
    await interrupt('password/change', savePassword);
    const { history } = mount({}, lost);
    await screen.findByText(PASSWORD_UNSURE);
    await pick('sk');
    await screen.findByText(NOT_SAVED);
    expect(await screen.findByText(PASSWORD_UNSURE)).toBeTruthy();
    await click(OPEN_PASSWORD);
    const field = await screen.findByLabelText(PASSWORD_FIELDS[0] as RegExp);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(field.isConnected).toBe(true);
    act(() => history.push('/settings/approvals'));
    await waitFor(() => expect(document.documentElement.lang).toBe('en'));
  });

  it('keeps the text when it comes from another tab', async () => {
    await interrupt('passkeys/pky_1/remove', removePhone);
    const { fromAnotherTab } = mount({}, never);
    const text = await screen.findByText(UNSURE);
    await fromAnotherTab('sk');
    expect(text.isConnected).toBe(true);
  });

  it('says the text on the page that a language comes with', async () => {
    await interrupt('passkeys/pky_1/remove', removePhone);
    const { history, fromAnotherTab } = mount({}, never, '/settings/approvals');
    await screen.findByRole('button', { name: 'Ada' });
    await fromAnotherTab('sk');
    act(() => history.push('/settings/account'));
    expect(await screen.findByText(UNSURE)).toBeTruthy();
    expect(document.documentElement.lang).toBe('sk');
  });
});

describe('a language that could not be saved (AUTH-07)', () => {
  it('lets a lost password be sent again with a passkey', async () => {
    const { sent } = mount({ 'password/change': lost }, lost);
    await pick('sk');
    await savePassword();
    await within(await passwordCard()).findByText(PASSWORD_UNSURE);
    await screen.findByText(NOT_SAVED);
    const tries = () => sent.filter(({ path }) => path === 'password/change').length;
    expect(tries()).toBe(1);
    await click(SAVE_PASSWORD);
    await waitFor(() => expect(tries()).toBe(2));
    expect(await within(await passwordCard()).findByText(PASSWORD_UNSURE)).toBeTruthy();
  });
});
