import * as channelsEn from '@kronaut/i18n/channels/messages/en';
import * as en from '@kronaut/i18n/messages/en';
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
  ],
};
