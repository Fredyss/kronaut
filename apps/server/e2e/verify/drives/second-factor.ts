import * as accountEn from '@kronaut/i18n/account/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { expect } from '@playwright/test';
import { type Drive, url } from './support.ts';

export const secondFactor: Drive = {
  steps: [
    {
      name: 'Follow the bar to the account page',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/'));
        await page.getByRole('link', { name: en.factor_bar_text({}) }).click();
        await expect(
          page.getByRole('region', { name: accountEn.factor_card_title({}) }),
        ).toBeVisible();
      },
    },
    {
      name: 'Ask for a setup link where no mail is set up',
      run: async (page) => {
        const card = page.getByRole('region', { name: accountEn.factor_card_title({}) });
        await card.getByRole('button', { name: accountEn.factor_link_send({}) }).click();
        await expect(card.getByRole('status')).toHaveText(accountEn.factor_link_unsent({}));
      },
    },
    {
      name: 'Hide the bar for a week',
      run: async (page) => {
        const bar = page.getByRole('complementary', { name: en.factor_bar_text({}) });
        await bar.getByRole('button', { name: en.factor_bar_hide({}) }).click();
        await expect(bar).toHaveCount(0);
        await page.reload();
        await expect(
          page.getByRole('region', { name: accountEn.factor_card_title({}) }),
        ).toBeVisible();
        await expect(bar).toHaveCount(0);
      },
    },
    {
      name: 'Open a setup link that is not valid',
      run: async (page, ctx) => {
        await page.goto(url(ctx, `/setup-link#token=${ctx.run}`));
        await page.getByLabel(en.login_password({}), { exact: true }).fill(ctx.run);
        await page.getByRole('button', { name: accountEn.factor_continue({}) }).click();
        await expect(page.getByRole('alert')).toHaveText(en.reset_invalid_link({}));
      },
    },
  ],
};
