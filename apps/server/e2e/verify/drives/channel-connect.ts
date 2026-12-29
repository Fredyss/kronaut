import * as channelsEn from '@kronaut/i18n/channels/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import * as systemEn from '@kronaut/i18n/system/messages/en';
import { expect } from '@playwright/test';
import { CHANNEL } from '../../env.ts';
import { type Drive, url } from './support.ts';

const bluesky = () => channelsEn.channels_connect_button({ name: en.provider_bluesky({}) });

export const channelConnect: Drive = {
  steps: [
    {
      name: 'See the seeded channel active',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/channels'));
        const channel = page.getByRole('listitem').filter({ hasText: CHANNEL.displayName });
        await expect(channel).toContainText(en.channel_status_active({}));
      },
    },
    {
      name: 'Open the add dialog',
      run: async (page) => {
        await page.getByRole('button', { name: channelsEn.channels_add({}) }).click();
        const dialog = page.getByRole('dialog', { name: channelsEn.channels_connect_title({}) });
        await expect(dialog.getByRole('button', { name: bluesky() })).toBeEnabled();
      },
    },
    {
      name: 'Pick Bluesky and enter a handle',
      run: async (page) => {
        const dialog = page.getByRole('dialog', { name: channelsEn.channels_connect_title({}) });
        await dialog.getByRole('button', { name: bluesky() }).click();
        await dialog
          .getByRole('textbox', { name: channelsEn.channels_handle_label({}) })
          .fill('verify.bsky.social');
        await expect(dialog.getByRole('button', { name: bluesky() })).toBeEnabled();
      },
    },
    {
      name: 'Go back to all networks',
      run: async (page) => {
        const dialog = page.getByRole('dialog', { name: channelsEn.channels_connect_title({}) });
        await dialog.getByRole('button', { name: channelsEn.channels_all_networks({}) }).click();
        await expect(
          dialog.getByRole('textbox', { name: channelsEn.channels_handle_label({}) }),
        ).toHaveCount(0);
      },
    },
    {
      name: 'Open the setup guide of a network that is not set up',
      run: async (page) => {
        const dialog = page.getByRole('dialog', { name: channelsEn.channels_connect_title({}) });
        await dialog
          .getByRole('region', { name: channelsEn.channels_not_set_up({}) })
          .getByRole('link', { name: en.provider_instagram({}) })
          .click();
        await expect(
          page.getByRole('heading', { name: systemEn.system_guide_steps_title({}) }),
        ).toBeVisible();
      },
    },
    {
      name: 'See every network and its state',
      run: async (page) => {
        await page.getByRole('link', { name: systemEn.system_network_back({}) }).click();
        const card = page.getByRole('region', { name: systemEn.system_provider_apps_title({}) });
        await expect(
          card.getByRole('listitem').filter({ hasText: en.provider_bluesky({}) }),
        ).toContainText(systemEn.system_provider_app_active({}));
        await expect(
          card.getByRole('listitem').filter({ hasText: en.provider_instagram({}) }),
        ).toContainText(systemEn.system_provider_app_none({}));
      },
    },
  ],
};
