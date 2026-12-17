import * as en from '@kronaut/i18n/messages/en';
import * as settingsEn from '@kronaut/i18n/settings/messages/en';
import { expect, type Page } from '@playwright/test';
import { type Drive, url } from './support.ts';

const brandName = (run: string) => `Verify brand ${run}`;
const brandField = (page: Page, run: string) =>
  page.getByRole('textbox', { name: settingsEn.settings_brand_name({ name: brandName(run) }) });

export const writeOutcome: Drive = {
  steps: [
    {
      name: 'Open the brand settings',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/settings/brands'));
        await expect(
          page.getByRole('textbox', { name: settingsEn.settings_brand_new({}) }),
        ).toBeVisible();
      },
    },
    {
      name: 'Add a brand whose answer is lost',
      run: async (page, ctx) => {
        await page.route(
          '**/v1/workspaces/*/brands',
          async (route) => {
            if (route.request().method() !== 'POST') return route.fallback();
            await route.fetch();
            await route.abort('connectionreset');
          },
          { times: 1 },
        );
        await page
          .getByRole('textbox', { name: settingsEn.settings_brand_new({}) })
          .fill(brandName(ctx.run));
        await page.getByRole('button', { name: settingsEn.settings_brand_add({}) }).click();
        await expect(page.getByText(en.error_unconfirmed({}))).toBeVisible();
        await expect(page.getByText(en.write_retry_safe({}))).toBeVisible();
      },
    },
    {
      name: 'Try again and see the brand once',
      run: async (page, ctx) => {
        await page.getByRole('button', { name: en.write_retry({}) }).click();
        await expect(brandField(page, ctx.run)).toHaveCount(1);
        await expect(page.getByText(en.error_unconfirmed({}))).toHaveCount(0);
      },
    },
  ],
  teardown: async (page, ctx) => {
    const archive = page.getByRole('button', {
      name: settingsEn.settings_brand_archive_of({ name: brandName(ctx.run) }),
    });
    if ((await archive.count()) === 1) await archive.click();
  },
};
