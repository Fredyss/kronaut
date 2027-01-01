import * as channelsEn from '@kronaut/i18n/channels/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { expect, type Locator, type Page, test } from '@playwright/test';
import { appUrl, CHANNEL } from './env.ts';

test('lists the seeded Bluesky channel and offers Bluesky in the add dialog', async ({ page }) => {
  await page.goto(appUrl('/'));
  await page
    .getByRole('navigation', { name: en.nav_label({}) })
    .getByRole('link', { name: en.nav_channels({}) })
    .click();
  await expect(
    page.getByRole('heading', { name: channelsEn.channels_title({}), level: 1 }),
  ).toBeVisible();

  const channel = page.getByRole('listitem').filter({ hasText: CHANNEL.displayName });
  await expect(channel).toContainText(en.provider_bluesky({}));
  await expect(channel).toContainText(CHANNEL.handle);
  await expect(channel).toContainText(en.channel_status_active({}));

  await page.getByRole('button', { name: channelsEn.channels_add({}) }).click();
  const dialog = page.getByRole('dialog', { name: channelsEn.channels_connect_title({}) });
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole('button', {
      name: channelsEn.channels_connect_button({ name: en.provider_bluesky({}) }),
    }),
  ).toBeEnabled();
});

const SPACED = 'Bakery and Coffee Roasters '.repeat(3);
const UNBROKEN = 'BakeryAndCoffeeRoasters'.repeat(3);

async function openChannels(
  page: Page,
  name: string,
  groupNames: readonly string[] = [name],
): Promise<Locator> {
  const brand = { id: 'brand', name, archivedAt: null };
  const groups = groupNames.map((of) => ({ id: of, name: of, channelIds: [] }));
  await page.route('**/v1/workspaces/*/brands', (route) =>
    route.fulfill({ json: { items: [brand] } }),
  );
  await page.route('**/v1/workspaces/*/groups', (route) =>
    route.fulfill({ json: { items: groups } }),
  );
  await page.route('**/v1/workspaces/*/channels', async (route) => {
    const response = await route.fetch();
    const { items } = (await response.json()) as { items: readonly object[] };
    const [first] = items;
    const channel = { ...first, displayName: name, brandId: brand.id, groupIds: groupNames };
    await route.fulfill({ response, json: { items: [channel] } });
  });
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(appUrl('/channels'));
  return page.getByRole('listitem').filter({ hasText: CHANNEL.handle });
}

async function rightEdge(part: Locator): Promise<number> {
  await expect(part).toBeVisible();
  const box = await part.boundingBox();
  return (box?.x ?? 0) + (box?.width ?? 0);
}

function sideways(page: Page): Promise<number> {
  return page.evaluate<number>('document.documentElement.scrollWidth - innerWidth');
}

test('keeps a long brand name and the open queue panel inside the card on a small phone', async ({
  page,
}) => {
  const card = await openChannels(page, SPACED);
  await card.getByRole('button', { name: channelsEn.channels_queue({}) }).click();
  const select = card.getByRole('combobox', { name: /^Brand/ });
  for (const part of [select, card.getByLabel(en.queue_zone({}))])
    expect(await rightEdge(part)).toBeLessThan(await rightEdge(card));
});

test('breaks long names without spaces on a small phone', async ({ page }) => {
  const card = await openChannels(page, UNBROKEN);
  await card.getByRole('button', { name: channelsEn.channels_disconnect({}) }).click();
  const chip = card.getByRole('listitem').filter({ hasText: UNBROKEN });
  const question = card.getByText(channelsEn.channels_disconnect_body({ name: UNBROKEN }));
  for (const part of [chip, question])
    expect.soft(await rightEdge(part)).toBeLessThan(await rightEdge(card));
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});

async function openGroupMenu(card: Locator): Promise<Locator> {
  await card.getByRole('button', { name: /^Change the groups/ }).click();
  const menu = card.getByRole('list', { name: /^Change the groups/ });
  await expect(menu).toBeVisible();
  return menu;
}

test('breaks a long name in the group menu on a small phone', async ({ page }) => {
  const card = await openChannels(page, UNBROKEN);
  const menu = await openGroupMenu(card);
  expect.soft((await menu.getByRole('checkbox').boundingBox())?.width).toBe(16);
  expect(await rightEdge(menu.getByText(UNBROKEN))).toBeLessThan(await rightEdge(card));
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});

const GROUPS = ['Local shops', 'Bratislava old town', 'Bakeries', 'Coffee roasters'];
const MORE_GROUPS = [...GROUPS, 'Restaurants', 'Hotels', 'Weekend markets at the lake'];

// The groups put the button at the end of its line, where the menu has the least room.
for (const [width, groups] of [
  [320, ['Local shops']],
  [700, GROUPS],
  [1100, MORE_GROUPS],
  [1280, MORE_GROUPS],
] as const)
  test(`keeps the group menu readable, by its card and on the page at ${width} px`, async ({
    page,
  }) => {
    const card = await openChannels(page, CHANNEL.displayName, groups);
    await page.setViewportSize({ width, height: 900 });
    const menu = await openGroupMenu(card);
    const box = await menu.boundingBox();
    expect(box?.width).toBeGreaterThan(150);
    expect(box?.x).toBeGreaterThan((await card.boundingBox())?.x ?? width);
    expect(await sideways(page)).toBeLessThanOrEqual(0);
  });
