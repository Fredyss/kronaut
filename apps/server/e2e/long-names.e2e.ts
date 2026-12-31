import * as accountEn from '@kronaut/i18n/account/messages/en';
import * as calendarEn from '@kronaut/i18n/calendar/messages/en';
import * as channelsEn from '@kronaut/i18n/channels/messages/en';
import * as settingsEn from '@kronaut/i18n/settings/messages/en';
import * as settingsSk from '@kronaut/i18n/settings/messages/sk';
import * as workspaceEn from '@kronaut/i18n/workspace/messages/en';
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

async function fill(page: Page, url: string, fields: RegExp, text: string): Promise<void> {
  await page.route(url, async (route) => {
    const response = await route.fetch();
    const json: unknown = JSON.parse(await response.text(), (key, value: unknown) =>
      fields.test(key) && typeof value === 'string' ? text : value,
    );
    await route.fulfill({ response, json });
  });
}

async function openBrands(page: Page, name: string, path: string): Promise<void> {
  const brand = { id: 'long', name, slug: 'long', archivedAt: null };
  await page.route('**/v1/workspaces/*/brands', (route) =>
    route.fulfill({ json: { items: [brand] } }),
  );
  await page.goto(appUrl(path));
}

async function expectOneLine(part: Locator): Promise<void> {
  await expect(part).toBeVisible();
  expect((await part.boundingBox())?.height).toBeLessThan(25);
}

async function expectChoice(page: Page): Promise<void> {
  const box = page.getByRole('checkbox', { name: NAME });
  await expect(box).toBeVisible();
  expect((await box.boundingBox())?.width).toBe(16);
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
  await page.setViewportSize({ width: 320, height: 900 });
  await openBrands(page, NAME, '/settings/brands/long');
  const style = settingsEn.settings_style_title({ name: NAME });
  await expectFits(page.getByRole('heading', { name: style }));
  await page.goto(appUrl('/settings/approvals'));
  await page.getByRole('switch', { name: NAME }).click();
  const row = await page.getByText(NAME, { exact: true }).boundingBox();
  expect(row?.width).toBeGreaterThan(150);
  const policy = settingsEn.settings_brand_policy_title({ name: NAME });
  await expectFits(page.getByRole('heading', { name: policy }));
});

test('breaks a long channel name in the dialogs that choose channels', async ({ page }) => {
  await fill(page, '**/v1/workspaces/*/channels', /^displayName$/, NAME);
  await page.route('**/v1/workspaces/*/channels/selections/*', (route) =>
    route.fulfill({ json: { items: [{ id: 'long', displayName: NAME, handle: NAME }] } }),
  );
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(appUrl('/settings/feeds'));
  await page.getByRole('button', { name: settingsEn.settings_feed_add({}) }).click();
  await expectChoice(page);
  await expectFits(page.getByRole('dialog'));
  await page.goto(appUrl('/'));
  await page.getByRole('button', { name: calendarEn.calendar_import_open({}) }).click();
  await expectChoice(page);
  await expectFits(page.getByRole('dialog'));
  await page.goto(appUrl('/channels?pick=long'));
  await expectChoice(page);
  await expectFits(
    page.getByRole('dialog', { name: channelsEn.channels_pick_title({}) }).getByRole('list'),
  );
});

test('breaks a long workspace name in the question before its deletion', async ({ page }) => {
  await fill(page, '**/v1/me', /^name$/, NAME);
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(appUrl('/settings/workspace-data'));
  await page.getByRole('button', { name: workspaceEn.workspace_deletion_open({}) }).click();
  await expectFits(page.getByRole('dialog'));
});

test('breaks a long passkey name before it is removed', async ({ page }) => {
  const passkeys = { counting: 1, stale: 0 };
  const secondFactor = { state: 'working', totp: 'on', passkeys, recoveryCodesLeft: 7 };
  await page.route('**/v1/me', async (route) => {
    const response = await route.fetch();
    const me = (await response.json()) as object;
    const json = { ...me, secondFactor: { ...secondFactor, needed: false, setupUntil: null } };
    await route.fulfill({ response, json });
  });
  const made = { createdAt: '2026-11-02T10:00:00.000Z', lastUsedAt: null, synced: true };
  const passkey = { id: 'long', name: NAME, ...made, state: 'counts' };
  await page.route('**/v1/auth/passkeys', (route) =>
    route.fulfill({ json: { host: 'localhost', items: [passkey] } }),
  );
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(appUrl('/settings/account'));
  await page.getByRole('button', { name: accountEn.passkey_remove_one({ name: NAME }) }).click();
  await expectFits(page.getByText(NAME, { exact: true }));
});

for (const width of [320, 360])
  test(`keeps the label of a wide control whole at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(appUrl('/settings/account'));
    const label = page.getByText(accountEn.account_display_name({}), { exact: true });
    await expectOneLine(label);
    const text = await label.boundingBox();
    const field = await page.getByLabel(accountEn.account_display_name({})).boundingBox();
    expect((text?.y ?? 0) + (text?.height ?? 0)).toBeLessThan(field?.y ?? 0);
  });

test('keeps a switch beside its label and long description', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(appUrl('/settings/notifications'));
  const control = page.getByRole('switch').first();
  await expect(control).toBeVisible();
  const row = control.locator('../..');
  const [around, box] = [await row.boundingBox(), await control.boundingBox()];
  const middle = (around?.y ?? 0) + (around?.height ?? 0) / 2;
  expect(Math.abs((box?.y ?? 0) + (box?.height ?? 0) / 2 - middle)).toBeLessThan(2);
});

for (const width of [320, 768])
  test(`keeps a brand and the text of its switch readable in Slovak at ${width} px`, async ({
    page,
  }) => {
    const name = 'Kníhkupectvo Medveďovci';
    await fill(page, '**/v1/me', /locale$/i, 'sk');
    await page.setViewportSize({ width, height: 900 });
    await openBrands(page, name, '/settings/approvals');
    await expectOneLine(page.getByText(name, { exact: true }));
    const text = page.getByText(settingsSk.settings_brand_override({}), { exact: true });
    await expect(text).toBeVisible();
    await expectFits(page.locator('section').filter({ has: text }).last());
  });
