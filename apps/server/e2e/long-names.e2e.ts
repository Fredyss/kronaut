import * as settingsEn from '@kronaut/i18n/settings/messages/en';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { appUrl } from './env.ts';

interface Sized {
  readonly scrollWidth: number;
  readonly clientWidth: number;
}

const NAME = 'BakeryAndCoffeeRoasters'.repeat(5);

async function openGroups(page: Page): Promise<void> {
  const group = { id: 'long', name: NAME, channelIds: [], channelSettings: [], savedTextId: null };
  await page.route('**/v1/workspaces/*/groups', (route) =>
    route.fulfill({ json: route.request().method() === 'GET' ? { items: [group] } : group }),
  );
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(appUrl('/settings/groups'));
}

async function expectFits(dialog: Locator): Promise<void> {
  await expect(dialog).toBeVisible();
  for (const part of [dialog, dialog.page().locator('html')]) {
    const hidden = await part.evaluate((node: Sized) => node.scrollWidth - node.clientWidth);
    expect(hidden).toBe(0);
  }
}

for (const label of [settingsEn.settings_group_members_of, settingsEn.settings_group_preset_of])
  test(`breaks a long name in the dialog "${label({ name: '…' })}"`, async ({ page }) => {
    await openGroups(page);
    const name = label({ name: NAME });
    await page.getByRole('button', { name }).click();
    await expectFits(page.getByRole('dialog', { name }));
  });

test('breaks a long name in the question before a delete', async ({ page }) => {
  await openGroups(page);
  await page
    .getByRole('button', { name: settingsEn.settings_group_delete({ name: NAME }) })
    .click();
  await expectFits(page.getByRole('alertdialog'));
});

test('breaks a long name in the message after a group is added', async ({ page }) => {
  await openGroups(page);
  await page.getByRole('button', { name: settingsEn.settings_group_new({}) }).click();
  await page.getByLabel(settingsEn.settings_group_name_label({})).fill(NAME);
  await page.getByRole('button', { name: settingsEn.settings_group_add({}) }).click();
  await expectFits(page.getByText(settingsEn.settings_group_created({ name: NAME })).locator('..'));
});

test('breaks a long brand name in the titles of its settings', async ({ page }) => {
  const brand = { id: 'long', name: NAME, slug: 'long', archivedAt: null };
  await page.route('**/v1/workspaces/*/brands', (route) =>
    route.fulfill({ json: { items: [brand] } }),
  );
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(appUrl(`/settings/brands/${brand.id}`));
  const style = settingsEn.settings_style_title({ name: NAME });
  await expectFits(page.getByRole('heading', { name: style }));
  await page.goto(appUrl('/settings/approvals'));
  await page.getByRole('switch', { name: NAME }).click();
  const row = await page.getByText(NAME, { exact: true }).boundingBox();
  expect(row?.width).toBeGreaterThan(150);
  const policy = settingsEn.settings_brand_policy_title({ name: NAME });
  await expectFits(page.getByRole('heading', { name: policy }));
});
