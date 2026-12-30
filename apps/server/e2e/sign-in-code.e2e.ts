import * as en from '@kronaut/i18n/messages/en';
import { expect, test } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { stepAt, totpCode } from '../src/identity/auth/second-factor/totp.ts';
import { appUrl, CODED_PERSON, fromEnv } from './env.ts';

test.use({ storageState: { cookies: [], origins: [] } });

test('signs in with the password and an authenticator code (AUTH-06)', async ({ page }) => {
  await page.goto(appUrl('/login'));
  await page.getByLabel(en.login_email({}), { exact: true }).fill(CODED_PERSON.email);
  await page.getByLabel(en.login_password({}), { exact: true }).fill(fromEnv('E2E_CODED_PASSWORD'));
  await page.getByRole('button', { name: en.login_submit({}), exact: true }).click();

  await expect(page.getByRole('heading', { name: en.login_code_title({}) })).toBeVisible();
  expect(await page.context().cookies()).toEqual([]);
  const code = page.getByLabel(en.login_code_label({}), { exact: true });
  await expect(code).toBeFocused();
  await code.fill('not a code');
  await code.press('Enter');
  await expect(page.getByRole('alert')).toHaveText(en.login_code_incorrect({}));

  const seed = Buffer.from(fromEnv('E2E_CODED_TOTP_SEED'), 'base64');
  await code.fill(totpCode(seed, stepAt(Temporal.Now.instant())));
  await code.press('Enter');
  await expect(page.getByRole('button', { name: CODED_PERSON.name })).toBeVisible();
});
