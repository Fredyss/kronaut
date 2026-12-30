import { randomBytes } from 'node:crypto';
import * as accountEn from '@kronaut/i18n/account/messages/en';
import * as integrationsEn from '@kronaut/i18n/integrations/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { expect, type Page, test } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { codeOfSecret } from '../src/identity/auth/second-factor/testing.ts';
import { appUrl, fromEnv, NEWCOMER } from './env.ts';

test.use({ storageState: { cookies: [], origins: [] } });

const password = randomBytes(18).toString('base64url');

async function enter(page: Page, label: string, value: string): Promise<void> {
  await page.getByRole('textbox', { name: label, exact: true }).fill(value);
}

async function scan(page: Page): Promise<string[]> {
  await expect(page.getByRole('img', { name: accountEn.factor_qr_label({}) })).toBeVisible();
  const secret = await page.getByRole('code').textContent();
  await enter(page, en.login_code_label({}), codeOfSecret(secret ?? '', Temporal.Now.instant()));
  await page.getByRole('button', { name: accountEn.factor_turn_on({}) }).click();
  await expect(page.getByRole('heading', { name: accountEn.factor_codes_title({}) })).toBeFocused();
  const codes = await page.getByRole('main').getByRole('listitem').allInnerTexts();
  await page.getByRole('checkbox', { name: accountEn.factor_codes_saved({}) }).check();
  await page.getByRole('button', { name: accountEn.factor_done({}) }).click();
  return codes;
}

async function makeKey(page: Page, name: string): Promise<void> {
  const me = await (await page.request.get(appUrl('/v1/me'))).json();
  const created = await page.request.post(appUrl(`/v1/workspaces/${me.workspaces[0].id}/grants`), {
    headers: { origin: new URL(appUrl('/')).origin },
    data: { name, scopes: ['posts:read'] },
  });
  expect(created.status()).toBe(201);
}

test('goes from the first link to an authenticator app, and replaces it, then checks the keys (AUTH-06)', async ({
  page,
}) => {
  await page.goto(fromEnv('E2E_NEWCOMER_LINK'));
  await page.getByLabel(en.reset_password({}), { exact: true }).fill(password);
  await page.getByLabel(en.reset_confirm({}), { exact: true }).fill(password);
  await page.getByRole('button', { name: en.reset_submit({}) }).click();
  await page.getByRole('button', { name: accountEn.factor_app({}) }).click();
  await page.getByRole('button', { name: accountEn.factor_continue({}) }).click();
  const codes = await scan(page);
  expect(codes).toHaveLength(10);

  await page.getByRole('button', { name: NEWCOMER.name }).click();
  await page.getByRole('button', { name: en.account_logout({}) }).click();
  await enter(page, en.login_email({}), NEWCOMER.email);
  await page.getByLabel(en.login_password({}), { exact: true }).fill(password);
  await page.getByRole('button', { name: en.login_submit({}), exact: true }).click();
  await page.getByRole('button', { name: en.login_code_use_recovery({}) }).click();
  await enter(page, en.login_code_recovery_label({}), codes[0] ?? '');
  await page.getByRole('button', { name: en.login_submit({}), exact: true }).click();
  await expect(page.getByRole('button', { name: NEWCOMER.name })).toBeVisible();

  await page.goto(appUrl('/settings/account'));
  await expect(page.getByText(accountEn.factor_codes_left({ count: 9 }))).toBeVisible();
  await page.getByRole('link', { name: accountEn.factor_replace({}) }).click();
  await page.getByRole('button', { name: accountEn.factor_continue({}) }).click();
  await scan(page);
  await expect(page.getByText(accountEn.factor_codes_left({ count: 10 }))).toBeVisible();
  await expect(page.getByText(accountEn.factor_needed({}))).toBeVisible();

  await makeKey(page, 'Reports');
  await page.goto(appUrl('/settings/tags'));
  await expect(page.getByRole('listitem').filter({ hasText: 'Reports' })).toBeVisible();
  await page.getByRole('button', { name: integrationsEn.integrations_review_mine({}) }).click();
  await expect(page).toHaveURL(appUrl('/settings/tags'));
  await page.reload();
  await expect(page.getByRole('button', { name: NEWCOMER.name })).toBeVisible();
  await expect(page).toHaveURL(appUrl('/settings/tags'));
});
