import * as channelsEn from '@kronaut/i18n/channels/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { expect, test } from '@playwright/test';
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

test('keeps a long brand name and the open queue panel inside the card on a small phone', async ({
  page,
}) => {
  const brand = { id: 'long', name: 'Bakery and Coffee Roasters '.repeat(3), archivedAt: null };
  await page.route('**/v1/workspaces/*/brands', (route) =>
    route.fulfill({ json: { items: [brand] } }),
  );
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(appUrl('/channels'));
  const channel = page.getByRole('listitem').filter({ hasText: CHANNEL.displayName });
  await channel.getByRole('button', { name: channelsEn.channels_queue({}) }).click();

  const card = await channel.boundingBox();
  const name = channelsEn.channels_brand_of({ name: CHANNEL.displayName });
  for (const part of [channel.getByLabel(name), channel.getByLabel(en.queue_zone({}))]) {
    await expect(part).toBeVisible();
    const box = await part.boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThan((card?.x ?? 0) + (card?.width ?? 0));
  }
});
