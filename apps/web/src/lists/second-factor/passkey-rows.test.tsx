// @vitest-environment happy-dom
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  APP,
  alertText,
  BOTH,
  CODES,
  click,
  failure,
  KEY,
  NONE,
  OLD,
  openPage,
  PHONE,
  SIGNED,
  withPasskeyBrowser,
} from './testing.tsx';

vi.mock('@simplewebauthn/browser', () => ({
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
  WebAuthnAbortService: { cancelCeremony: vi.fn() },
}));

withPasskeyBrowser();

describe('the passkeys on the account page (AUTH-07)', () => {
  it('lists them with their dates, and says which one works no more', async () => {
    const factor = { ...KEY, passkeys: { counting: 1, stale: 1 } };
    openPage('/settings/account', { factor, items: [PHONE, OLD] });
    await screen.findByText(
      /^Added Dec \d+, 2026.* · last used Dec \d+, 2026.* · copied by your password manager$/,
    );
    expect(screen.getByText(/^Made for another address/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Rename Old' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Remove Old' })).toBeTruthy();
  });

  it('renames one with a passkey as proof', async () => {
    const rename = () => new Response(null, { status: 204 });
    const { sent } = openPage('/settings/account', {
      ...{ factor: KEY, items: [PHONE], replies: { 'passkeys/pky_1': rename } },
    });
    await click('Rename Phone');
    fireEvent.change(await screen.findByLabelText('Name of the passkey'), {
      target: { value: 'Laptop' },
    });
    await click('Rename');
    await screen.findByText('Passkey renamed');
    expect(sent.at(-1)).toEqual({
      path: 'passkeys/pky_1',
      body: { passkey: SIGNED, name: 'Laptop' },
    });
  });

  it('shows the new recovery codes when another one stays, also once the row is gone', async () => {
    const items = [PHONE];
    const { become } = openPage('/settings/account', {
      ...{ factor: BOTH, items },
      replies: {
        'passkeys/pky_1/remove': () => {
          items.length = 0;
          become(APP);
          return Response.json({ recoveryCodes: CODES });
        },
      },
    });
    await click('Remove Phone');
    expect(await screen.findByText(/^It will no longer sign you in/)).toBeTruthy();
    await click('Remove');
    await screen.findByText(CODES[0] ?? '');
    fireEvent.click(screen.getByRole('checkbox', { name: 'I saved them' }));
    await click('Done');
    expect(await screen.findByText(/^You have no passkey yet/)).toBeTruthy();
  });

  it("can't be left while one is being removed, because the answer can hold codes", async () => {
    const held = Promise.withResolvers<Response>();
    const { history, sent } = openPage('/settings/account', {
      ...{ factor: BOTH, items: [PHONE] },
      replies: { 'passkeys/pky_1/remove': () => held.promise },
    });
    await click('Remove Phone');
    await click('Remove');
    await waitFor(() => expect(sent.at(-1)?.path).toBe('passkeys/pky_1/remove'));
    await act(async () => history.push('/'));
    expect(history.location.pathname).toBe('/settings/account');
    held.resolve(Response.json({ recoveryCodes: CODES }));
    expect(await screen.findByText(CODES[0] ?? '')).toBeTruthy();
  });

  it('says that it may be gone when the answer got lost, also once its row is gone', async () => {
    const items = [PHONE];
    const { become } = openPage('/settings/account', {
      ...{ factor: BOTH, items },
      replies: {
        'passkeys/pky_1/remove': () => {
          items.length = 0;
          become(APP);
          return failure(500, 'internal');
        },
      },
    });
    await click('Remove Phone');
    await click('Remove');
    expect(await screen.findByText(/^You have no passkey yet/)).toBeTruthy();
    expect(await alertText()).toMatch(/^Kronaut couldn't confirm this change/);
  });

  it('keeps the last one of a person whose role needs it', async () => {
    openPage('/settings/account', { factor: KEY, items: [PHONE] });
    await click('Remove Phone');
    expect(await screen.findByText(/^Your role needs a second step/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Confirm with a passkey' })).toBeNull();
  });

  it('says that the password alone opens the account after the last one', async () => {
    openPage('/settings/account', { factor: { ...KEY, needed: false }, items: [PHONE] });
    await click('Remove Phone');
    expect(await screen.findByText(/^Your password alone will open/)).toBeTruthy();
  });

  it('lets the app go while a passkey stays, and says what happens', async () => {
    openPage('/settings/account', { factor: BOTH, items: [PHONE] });
    await click('Remove the app');
    expect(await screen.findByText(/^You get ten new recovery codes/)).toBeTruthy();
    expect(screen.queryByRole('note')).toBeNull();
  });

  it.each([
    ['the app beside a passkey of another address', 'Remove the app', { totp: 'on', counting: 0 }],
    ['the last passkey that works', 'Remove Phone', { totp: 'none', counting: 1 }],
  ] as const)('warns that only a recovery code is left without %s', async (_what, name, of) => {
    const passkeys = { counting: of.counting, stale: 1 };
    const factor = { ...BOTH, needed: false, totp: of.totp, passkeys };
    openPage('/settings/account', { factor, items: of.counting === 1 ? [PHONE, OLD] : [OLD] });
    await click(name);
    expect((await screen.findByRole('note')).textContent).toMatch(/^After this, you get in only/);
  });

  it('says that the list could not be loaded, and offers no passkey before it is there', async () => {
    const answer = Promise.withResolvers<Response>();
    openPage('/settings/account', { factor: KEY, list: () => answer.promise });
    await screen.findByText('Passkeys', { exact: true });
    expect(screen.queryByRole('link', { name: 'Add a passkey' })).toBeNull();
    answer.resolve(failure(400, 'invalid_request'));
    expect(await screen.findByRole('link', { name: 'Add a passkey' })).toBeTruthy();
    expect(await screen.findByText('Check the fields and try again.')).toBeTruthy();
  });

  it('says why none can be added on this address', async () => {
    openPage('/settings/account', { factor: APP, host: null });
    expect(await screen.findByText(/^Passkeys need a web address with HTTPS/)).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Add a passkey' })).toBeNull();
  });
});

describe('the bar above the app (AUTH-07)', () => {
  it.each([
    [KEY, false],
    [{ ...NONE, state: 'stuck' as const, passkeys: { counting: 0, stale: 1 } }, true],
  ])('asks only a person without a working second step', async (factor, shown) => {
    openPage('/settings/account', { factor });
    await screen.findByRole('heading', { name: 'Ways to sign in' });
    const bar = { name: 'Add a second step to your sign-in' };
    if (shown) expect(await screen.findByRole('complementary', bar)).toBeTruthy();
    else expect(screen.queryByRole('complementary', bar)).toBeNull();
  });
});
