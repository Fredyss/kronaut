import { randomBytes } from 'node:crypto';
import * as accountEn from '@kronaut/i18n/account/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { appUrl, fromEnv, PASSKEY_NEWCOMER } from './env.ts';
import { addAuthenticator } from './virtual-authenticator.ts';

test.use({ storageState: { cookies: [], origins: [] } });

const password = randomBytes(18).toString('base64url');

async function press(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name, exact: true }).click();
}

async function expectAskedBeforeReload(page: Page): Promise<void> {
  const asked = page.waitForEvent('dialog');
  await page.evaluate('setTimeout(() => location.reload())');
  const dialog = await asked;
  expect(dialog.type()).toBe('beforeunload');
  await dialog.dismiss();
}

async function saveCodes(page: Page, within: Locator): Promise<string[]> {
  await expect(page.getByRole('heading', { name: accountEn.factor_codes_title({}) })).toBeFocused();
  const codes = await within.getByRole('listitem').allInnerTexts();
  await expectAskedBeforeReload(page);
  await page.getByRole('checkbox', { name: accountEn.factor_codes_saved({}) }).check();
  await press(page, accountEn.factor_done({}));
  return codes;
}

async function signOut(page: Page): Promise<void> {
  await press(page, PASSKEY_NEWCOMER.name);
  await press(page, en.account_logout({}));
  await expect(page.getByRole('heading', { name: en.login_title({}) })).toBeVisible();
}

async function signInWithPasskey(page: Page): Promise<void> {
  await press(page, en.login_passkey({}));
  await expect(page.getByRole('button', { name: PASSKEY_NEWCOMER.name })).toBeVisible();
}

// The browser goes back first, and then the page returns it: two moves.
async function expectStaysOnBack(page: Page): Promise<void> {
  await page.evaluate(`new Promise((resolve) => {
    let moves = 0;
    addEventListener('popstate', () => ++moves === 2 && resolve());
    history.back();
  })`);
  await expect(page).toHaveURL(/add=passkey/);
}

test('goes from the first link to a passkey, signs in with it alone, then swaps it for another (AUTH-07)', async ({
  page,
}) => {
  const laptop = await addAuthenticator(page, null);
  await page.goto(fromEnv('E2E_PASSKEY_NEWCOMER_LINK'));
  await page.getByLabel(en.reset_password({}), { exact: true }).fill(password);
  await page.getByLabel(en.reset_confirm({}), { exact: true }).fill(password);
  await press(page, en.reset_submit({}));
  await page.getByRole('button', { name: accountEn.factor_pick_passkey({}) }).click();
  await page.getByLabel(accountEn.passkey_name({})).fill('Laptop');
  await laptop.verifies(false);
  await press(page, accountEn.passkey_make({}));
  await expect(page.getByRole('alert')).toHaveText(accountEn.passkey_not_made({}));
  await laptop.verifies(true);
  const answer = Promise.withResolvers<void>();
  await page.route('**/v1/auth/passkeys', async (route) => {
    await answer.promise;
    await route.continue();
  });
  const asked = page.waitForRequest('**/v1/auth/passkeys');
  await press(page, accountEn.passkey_make({}));
  await asked;
  await expectStaysOnBack(page);
  answer.resolve();
  expect(await saveCodes(page, page.getByRole('main'))).toHaveLength(10);

  await signOut(page);
  await signInWithPasskey(page);

  await page.goto(appUrl('/settings/account'));
  await page.getByRole('link', { name: accountEn.passkey_add({}) }).click();
  await press(page, accountEn.factor_continue({}));
  await page.getByLabel(accountEn.passkey_name({})).fill('Phone');
  await press(page, accountEn.passkey_make({}));
  await expect(page.getByRole('alert')).toHaveText(accountEn.passkey_exists({}));
  await laptop.remove();
  await addAuthenticator(page, null);
  await press(page, accountEn.passkey_make({}));
  await expect(page.getByText(accountEn.passkey_added({}))).toBeVisible();

  await press(page, accountEn.passkey_rename_one({ name: 'Phone' }));
  await page.getByLabel(accountEn.passkey_name({})).fill('New phone');
  await press(page, accountEn.passkey_rename({}));
  await expect(page.getByText('New phone', { exact: true })).toBeVisible();

  await press(page, accountEn.passkey_remove_one({ name: 'Laptop' }));
  await press(page, accountEn.passkey_remove({}));
  const card = page.getByRole('region', { name: accountEn.factor_card_title({}) });
  expect(await saveCodes(page, card)).toHaveLength(10);
  await expect(page.getByText('Laptop', { exact: true })).toHaveCount(0);
  await press(page, accountEn.passkey_remove_one({ name: 'New phone' }));
  await expect(page.getByText(accountEn.passkey_keep({}))).toBeVisible();

  await signOut(page);
  await signInWithPasskey(page);
});
