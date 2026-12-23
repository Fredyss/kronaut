import * as settingsEn from '@kronaut/i18n/settings/messages/en';
import * as systemEn from '@kronaut/i18n/system/messages/en';
import { expect, type Page } from '@playwright/test';
import { type Drive, url } from './support.ts';

const turnOn = (page: Page) =>
  page.getByRole('button', { name: settingsEn.settings_assistant_turn_on({}) });
const turnOff = (page: Page) =>
  page.getByRole('button', { name: settingsEn.settings_assistant_turn_off({}) });

export const assistantSettings: Drive = {
  steps: [
    {
      name: 'Read what is sent before turning it on',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/settings/assistant'));
        await expect(page.getByRole('status')).toHaveText(settingsEn.settings_assistant_off({}));
        await expect(
          page.getByRole('region', { name: settingsEn.settings_assistant_sent_title({}) }),
        ).toContainText('Anthropic');
        await expect(turnOn(page)).toBeVisible();
      },
    },
    {
      name: 'Turn it on with the keyboard',
      run: async (page) => {
        await turnOn(page).focus();
        await page.keyboard.press('Enter');
        await expect(turnOff(page)).toBeVisible();
        await expect(turnOff(page)).toBeFocused();
      },
    },
    {
      name: 'Still on after a reload, then turn it off',
      run: async (page) => {
        await page.reload();
        await turnOff(page).click();
        await expect(turnOn(page)).toBeVisible();
      },
    },
    {
      name: "See the month's spending on the System page",
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/settings/system'));
        const card = page.getByRole('region', { name: systemEn.system_assistant_title({}) });
        await card.scrollIntoViewIfNeeded();
        await expect(card).toContainText('claude-sonnet-5-6');
        await expect(card).toContainText('$0.00 of $10.00');
      },
    },
  ],
  teardown: async (page, ctx) => {
    await page.goto(url(ctx, '/settings/assistant'));
    await expect(turnOn(page).or(turnOff(page))).toBeVisible();
    if (await turnOff(page).isVisible()) await turnOff(page).click();
    await expect(turnOn(page)).toBeVisible();
  },
};
