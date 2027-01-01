import * as composeEn from '@kronaut/i18n/compose/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { expect, type Page } from '@playwright/test';
import { CHANNEL } from '../../env.ts';
import {
  type Drive,
  type DriveContext,
  fillScheduledPost,
  scheduledInCalendar,
  url,
} from './support.ts';

const scheduled = (ctx: DriveContext) => `Verify composer ${ctx.run}`;
const delayed = (ctx: DriveContext) => `Verify delay ${ctx.run}`;
const draft = (ctx: DriveContext) => `Verify draft ${ctx.run}`;

const DELAY = /^30 min after the part before$/;
const delaySelect = (page: Page) => page.getByLabel(composeEn.compose_reply_delay({ position: 1 }));

async function postPageOpen(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/posts\/[^/]+$/);
  await expect(
    page.getByRole('heading', { name: en.post_title({}), level: 1, exact: true }),
  ).toBeVisible();
}

export const composer: Drive = {
  steps: [
    {
      name: 'Fill a post scheduled a week ahead',
      run: async (page, ctx) => {
        await fillScheduledPost(page, ctx, scheduled(ctx));
        await expect(
          page.getByRole('heading', { name: composeEn.compose_title({}), level: 1 }),
        ).toBeVisible();
      },
    },
    {
      name: 'Schedule it and land on the post page',
      run: async (page) => {
        await page.getByRole('button', { name: en.compose_schedule({}) }).click();
        await postPageOpen(page);
      },
    },
    {
      name: 'See it scheduled in the calendar list',
      run: (page, ctx) => scheduledInCalendar(page, ctx, scheduled(ctx)),
    },
    {
      name: 'Keep a second post as a draft',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/compose'));
        await page
          .getByRole('textbox', { name: composeEn.compose_text_label({}) })
          .fill(draft(ctx));
        await page.getByRole('checkbox', { name: CHANNEL.displayName }).check();
        await page.getByRole('radio', { name: composeEn.compose_keep_draft({}) }).check();
        await page.getByRole('button', { name: en.compose_save_draft({}) }).click();
        await postPageOpen(page);
        await expect(page.getByRole('main')).toContainText(en.destination_state_draft({}));
      },
    },
    {
      name: 'Set a delay for a reply and see it in the preview',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/compose'));
        await page
          .getByRole('textbox', { name: composeEn.compose_text_label({}) })
          .fill(delayed(ctx));
        await page.getByRole('checkbox', { name: CHANNEL.displayName }).check();
        await page.getByRole('button', { name: composeEn.compose_add_reply({}) }).click();
        await page
          .getByRole('textbox', { name: composeEn.compose_reply_label({ position: 1 }) })
          .fill('The link is here');
        await delaySelect(page).selectOption('30');
        await expect(page.getByRole('listitem').getByText(DELAY).last()).toBeVisible();
        await page.getByRole('radio', { name: composeEn.compose_keep_draft({}) }).check();
        await delaySelect(page).scrollIntoViewIfNeeded();
      },
    },
    {
      name: 'Save it and open it again with the same delay',
      run: async (page) => {
        await page.getByRole('button', { name: en.compose_save_draft({}) }).click();
        await postPageOpen(page);
        await expect(page.getByText(DELAY)).toBeVisible();
        await page.getByRole('link', { name: en.post_action_edit({}) }).click();
        await expect(delaySelect(page)).toHaveValue('30');
      },
    },
  ],
};
