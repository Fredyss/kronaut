import { randomBytes } from 'node:crypto';
import * as accountEn from '@kronaut/i18n/account/messages/en';
import * as calendarEn from '@kronaut/i18n/calendar/messages/en';
import * as composeEn from '@kronaut/i18n/compose/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { expect, type Page, test } from '@playwright/test';
import { AUTH_FILE, appUrl, fromEnv, OWNER } from './env.ts';

const password = randomBytes(18).toString('base64url');

async function signIn(page: Page, secret: string): Promise<void> {
  await page.getByLabel(en.login_email({}), { exact: true }).fill(OWNER.email);
  await page.getByLabel(en.login_password({}), { exact: true }).fill(secret);
  await page.getByRole('button', { name: en.login_submit({}), exact: true }).click();
}

async function signOut(page: Page): Promise<void> {
  await page.getByRole('button', { name: OWNER.name }).click();
  await page.getByRole('button', { name: en.account_logout({}) }).click();
  await expect(page.getByRole('heading', { name: en.login_title({}) })).toBeVisible();
}

const textField = (page: Page) =>
  page.getByRole('textbox', { name: composeEn.compose_text_label({}) });

async function expectSignedIn(page: Page): Promise<void> {
  await expect(page.getByRole('navigation', { name: en.nav_label({}) })).toBeVisible();
  await expect(page.getByRole('button', { name: OWNER.name })).toBeVisible();
}

test('sets a password, signs out, rejects a wrong password and signs in', async ({ page }) => {
  await page.goto(fromEnv('E2E_SETUP_LINK'));
  await expect(page.getByRole('heading', { name: en.reset_title({}) })).toBeVisible();
  await page.getByLabel(en.reset_password({}), { exact: true }).fill(password);
  await page.getByLabel(en.reset_confirm({}), { exact: true }).fill(password);
  await page.getByRole('button', { name: en.reset_submit({}) }).click();

  await expect(page.getByRole('heading', { name: accountEn.factor_title({}) })).toBeVisible();
  await page.getByRole('button', { name: accountEn.factor_later({}) }).click();
  await expectSignedIn(page);

  await signOut(page);

  await signIn(page, `${password}-wrong`);
  await expect(
    page.getByRole('alert').filter({ hasText: en.error_invalid_credentials({}) }),
  ).toBeVisible();

  await signIn(page, password);
  await expectSignedIn(page);
  await page.context().storageState({ path: AUTH_FILE });
});

test('shows nothing of a session when the next page is stopped on its way', async ({ page }) => {
  await page.goto(appUrl('/login'));
  await signIn(page, password);
  await expectSignedIn(page);
  await page.getByRole('link', { name: en.nav_channels({}), exact: true }).click();
  await expect(page).toHaveURL(/\/channels$/);

  const next = Promise.withResolvers<void>();
  await page.route(/\/login$/, async (route) => {
    await next.promise;
    await route.continue().catch(() => undefined);
  });
  const asked = page.waitForRequest(/\/login$/);
  await page.getByRole('button', { name: OWNER.name }).click();
  await page.getByRole('button', { name: en.account_logout({}) }).click();
  await asked;
  // Playwright's own calls wait for the page that is on its way.
  const browser = await page.context().newCDPSession(page);
  await browser.send('Page.stopLoading');
  await expect(page.locator('body')).toBeHidden();
  await browser.send('Runtime.evaluate', { expression: 'history.back()' });
  await expect(page.getByRole('heading', { name: en.login_title({}) })).toBeVisible();
  next.resolve();
});

test('leaves nothing of a session on the page when it ends', async ({ page, context }) => {
  const asked: string[] = [];
  page.on('dialog', (dialog) => {
    asked.push(dialog.type());
    void dialog.accept();
  });
  await page.goto(appUrl('/login'));
  await signIn(page, password);
  await expectSignedIn(page);

  const channels = page.getByRole('link', { name: en.nav_channels({}), exact: true });
  await channels.click();
  await expect(page).toHaveURL(/\/channels$/);
  await page.getByRole('link', { name: en.calendar_title({}), exact: true }).click();
  await page
    .getByRole('link', { name: calendarEn.calendar_create_post({}), exact: true })
    .first()
    .click();
  await textField(page).fill('Not saved');
  const other = await context.newPage();
  await other.goto(appUrl('/'));
  await signOut(other);
  // The same person here, so the answer names somebody else once.
  await page.route('**/v1/me', async (route) => {
    const response = await route.fetch();
    const me = await response.json();
    await route.fulfill({ response, json: { ...me, user: { ...me.user, id: 'usr_other' } } });
    await page.unroute('**/v1/me');
  });
  const loaded = page.waitForEvent('load');
  await signIn(other, password);
  await loaded;
  await expect(textField(page)).toHaveText('');

  await textField(page).fill('Of the next person');
  await page.goBack();
  await page.getByRole('button', { name: en.post_discard_keep({}) }).click();
  await expect(page).toHaveURL(/compose=new/);
  await expect(textField(page)).toHaveText('Of the next person');
  await page.goBack();
  await page.getByRole('button', { name: en.post_discard_confirm({}) }).click();
  await expect(page).not.toHaveURL(/compose/);

  await page.goto(appUrl('/compose'));
  await channels.click();
  await expect(page).toHaveURL(/\/channels$/);
  await page.goBack();
  await textField(page).fill('Not saved either');
  await signOut(page);
  await page.goForward();
  await expect(page.getByRole('heading', { name: en.login_title({}) })).toBeVisible();
  await expect(page.getByText('Not saved')).toHaveCount(0);
  expect(asked).toEqual([]);
});
