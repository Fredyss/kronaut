import * as en from '@kronaut/i18n/messages/en';
import { expect, test } from '@playwright/test';
import { appUrl } from './env.ts';

test('shows the pointer cursor on buttons and selects', async ({ page }) => {
  await page.goto(appUrl('/settings/account'));
  await expect(page.getByRole('button', { name: en.theme_light({}) })).toHaveCSS(
    'cursor',
    'pointer',
  );
  await expect(page.getByRole('main').getByLabel(en.locale_label({}), { exact: true })).toHaveCSS(
    'cursor',
    'pointer',
  );
});

test('flips the theme between light and dark without a native tooltip', async ({ page }) => {
  await page.goto(appUrl('/settings/account'));
  const html = page.locator('html');
  const light = page.getByRole('button', { name: en.theme_light({}) });
  await expect(light).toBeVisible();
  await expect(light).not.toHaveAttribute('title');

  await light.click();
  await expect(page.getByRole('button', { name: en.theme_dark({}) })).toBeVisible();
  await expect(html).toHaveClass(/\bdark\b/);

  await page.getByRole('button', { name: en.theme_dark({}) }).click();
  await expect(page.getByRole('button', { name: en.theme_light({}) })).toBeVisible();
  await expect(html).toHaveClass(/\blight\b/);
});

test('starts at dark on a dark OS and one click gives light', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(appUrl('/settings/account'));
  const html = page.locator('html');

  await page.getByRole('button', { name: en.theme_dark({}) }).click();
  await expect(page.getByRole('button', { name: en.theme_light({}) })).toBeVisible();
  await expect(html).toHaveClass(/\blight\b/);
});
