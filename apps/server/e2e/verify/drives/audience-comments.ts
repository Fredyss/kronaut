import * as audienceEn from '@kronaut/i18n/audience/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { expect } from '@playwright/test';
import { type Drive, url } from './support.ts';

export const audienceComments: Drive = {
  steps: [
    {
      name: 'Open Comments from the navigation',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/channels'));
        await page.getByRole('link', { name: en.nav_audience({}) }).click();
        await expect(
          page.getByRole('heading', { name: en.nav_audience({}), exact: true }),
        ).toBeVisible();
        await expect(
          page.getByRole('heading', { name: audienceEn.audience_no_channels_title({}) }),
        ).toBeVisible();
      },
    },
    {
      name: 'Go to the channels to connect one',
      run: async (page) => {
        await page.getByRole('link', { name: audienceEn.audience_to_channels({}) }).click();
        await expect(page).toHaveURL(/\/channels/);
      },
    },
  ],
};
