import * as en from '@kronaut/i18n/messages/en';
import * as sk from '@kronaut/i18n/messages/sk';
import { expect, test } from '@playwright/test';
import { appUrl } from './env.ts';

interface Scrolled {
  readonly scrollWidth: number;
  readonly clientWidth: number;
}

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

for (const width of [320, 390, 640])
  test(`opens the notifications inside a screen of ${width} px`, async ({ page }) => {
    await page.route('**/v1/me', async (route) => {
      const response = await route.fetch();
      const me = (await response.json()) as { user: object };
      const user = { ...me.user, displayName: 'Katarína Medveďovičová' };
      await route.fulfill({ response, json: { ...me, user } });
    });
    await page.setViewportSize({ width, height: 900 });
    await page.goto(appUrl('/settings/account'));
    const bell = page.getByRole('button', { name: en.notifications_title({}), exact: true });
    await bell.click();
    const panel = page.locator(`[id="${await bell.getAttribute('aria-controls')}"]`);
    await expect(panel).toBeInViewport({ ratio: 1 });
    const [above, box] = [await bell.boundingBox(), await panel.boundingBox()];
    const gap = (box?.y ?? 0) - (above?.y ?? 0) - (above?.height ?? 0);
    expect(gap).toBeGreaterThan(0);
    expect(gap).toBeLessThan(24);
  });

for (const width of [320, 390, 1280])
  test(`shows the whole head of the notifications in Slovak at ${width} px`, async ({ page }) => {
    await page.route('**/v1/me', async (route) => {
      const response = await route.fetch();
      const me = await response.text();
      const body = me.replace(/"(\w*locale)":(?:null|"\w+")/gi, '"$1":"sk"');
      await route.fulfill({ response, body });
    });
    const at = '2026-12-20T10:00:00.000Z';
    const post = { postId: 'p', destinationId: null, excerpt: 'Hi', reason: null, state: null };
    const channel = { socialAccountId: 'c', provider: 'bluesky', accountLabel: 'Ada' };
    const item = { id: 'n', kind: 'failed', createdAt: at, readAt: null, accountHandle: 'ada' };
    await page.route('**/v1/workspaces/*/notifications?*', (route) =>
      route.fulfill({ json: { unread: 1, items: [{ ...item, ...post, ...channel }] } }),
    );
    await page.setViewportSize({ width, height: 900 });
    await page.goto(appUrl('/settings/account'));
    await page.getByRole('button', { name: sk.notifications_button({ count: 1 }) }).click();
    const all = page.getByRole('button', { name: sk.notifications_mark_all({}), exact: true });
    await expect(all).toBeInViewport({ ratio: 1 });
    const hidden = await all
      .locator('../..')
      .evaluate((panel: Scrolled) => panel.scrollWidth - panel.clientWidth);
    expect(hidden).toBe(0);
  });
