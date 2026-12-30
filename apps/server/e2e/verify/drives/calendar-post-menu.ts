import * as calendarEn from '@kronaut/i18n/calendar/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { expect, type Page } from '@playwright/test';
import {
  type Drive,
  type DriveContext,
  fillScheduledPost,
  scheduledInCalendar,
} from './support.ts';

const text = (ctx: DriveContext) => `Verify menu ${ctx.run}`;

async function openMenu(page: Page, ctx: DriveContext): Promise<void> {
  const options = page
    .getByRole('button', { name: calendarEn.calendar_entry_options({ text: text(ctx) }) })
    .first();
  await options.scrollIntoViewIfNeeded();
  await options.click();
  await expect(page.getByRole('menu')).toBeVisible();
}

export const calendarPostMenu: Drive = {
  steps: [
    {
      name: 'Schedule a post to act on',
      run: async (page, ctx) => {
        await fillScheduledPost(page, ctx, text(ctx));
        await page.getByRole('button', { name: en.compose_schedule({}) }).click();
        await expect(page).toHaveURL(/\/posts\/[^/]+$/);
        await scheduledInCalendar(page, ctx, text(ctx));
      },
    },
    {
      name: 'Open the post menu',
      run: openMenu,
    },
    {
      name: 'Preview the post',
      run: async (page) => {
        await page.getByRole('menuitem', { name: calendarEn.calendar_entry_preview({}) }).click();
        const preview = page.getByRole('dialog', { name: en.post_preview_title({}) });
        await expect(preview).toBeVisible();
        await preview.getByRole('button', { name: en.close({}) }).click();
        await expect(preview).toHaveCount(0);
      },
    },
    {
      name: 'Duplicate the post',
      run: async (page, ctx) => {
        await openMenu(page, ctx);
        await page.getByRole('menuitem', { name: en.post_action_duplicate({}) }).click();
        const dialog = page.getByRole('dialog', { name: en.post_edit_title({}) });
        await expect(dialog).toBeVisible();
        await dialog.getByRole('button', { name: en.close({}) }).click();
        await expect(dialog).toHaveCount(0);
        await expect(page.getByRole('link', { name: text(ctx) })).toHaveCount(2);
      },
    },
    {
      name: 'Read that deleting a copy is final',
      run: async (page, ctx) => {
        await openMenu(page, ctx);
        await page.getByRole('menuitem', { name: en.post_action_delete({}) }).click();
        await expect(page.getByText(en.post_delete_body({}))).toBeVisible();
      },
    },
    {
      name: 'Delete one copy after confirming',
      run: async (page, ctx) => {
        await page.getByRole('button', { name: en.post_delete_confirm({}) }).click();
        await expect(
          page.getByRole('status').filter({ hasText: en.post_deleted({}) }),
        ).toBeVisible();
        await expect(page.getByRole('link', { name: text(ctx) })).toHaveCount(1);
      },
    },
  ],
};
