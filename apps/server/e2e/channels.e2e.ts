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
