import * as analyticsEn from '@kronaut/i18n/analytics/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { expect } from '@playwright/test';
import { type Drive, url } from './support.ts';

export const analytics: Drive = {
  steps: [
    {
      name: 'Open Analytics from the navigation',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/channels'));
        await page.getByRole('link', { name: en.analytics_title({}) }).click();
        await expect(page.getByRole('heading', { name: en.analytics_title({}) })).toBeVisible();
      },
    },
    {
      name: 'Pick a longer period',
      run: async (page) => {
        await page
          .getByRole('combobox', { name: analyticsEn.stats_range_label({}) })
          .selectOption('90');
        await expect(page).toHaveURL(/days=90/);
      },
    },
    {
      name: 'Open a link with a post type filter',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/analytics?type=reel'));
        const type = page.getByRole('combobox', { name: analyticsEn.stats_type_filter({}) });
        await expect(type).toHaveValue('reel');
        await type.selectOption('');
        await expect(page).not.toHaveURL(/type=/);
      },
    },
  ],
};
