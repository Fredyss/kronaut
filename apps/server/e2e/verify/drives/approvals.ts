import * as composeEn from '@kronaut/i18n/compose/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import * as postEn from '@kronaut/i18n/post/messages/en';
import * as settingsEn from '@kronaut/i18n/settings/messages/en';
import { expect, type Page } from '@playwright/test';
import {
  type Drive,
  type DriveContext,
  fillScheduledPost,
  scheduledInCalendar,
  url,
} from './support.ts';

const HOST = 'evil.example';
const start = (ctx: DriveContext) => `Verify approval ${ctx.run}`;
const text = (ctx: DriveContext) => `${start(ctx)} he\u200Bllo https://bank.example@${HOST}/login`;
const reply = (ctx: DriveContext) => `Verify reply ${ctx.run}`;

function decided(page: Page, ctx: DriveContext) {
  const [said] = postEn.decided_approve({ text: '|' }).split('|');
  return page.getByRole('status').filter({ hasText: `${said}${start(ctx)}` });
}

async function setPolicy(page: Page, ctx: DriveContext, required: boolean): Promise<void> {
  await page.goto(url(ctx, '/settings/approvals'));
  const needed = page.getByRole('checkbox', { name: settingsEn.settings_approval_required({}) });
  await needed.setChecked(required);
  if (required) {
    await page.getByRole('checkbox', { name: settingsEn.settings_allow_self({}) }).check();
  }
  await page.getByRole('button', { name: en.settings_save({}) }).click();
  await expect(
    page.getByRole('status').filter({ hasText: settingsEn.settings_saved({}) }),
  ).toBeVisible();
}

export const approvals: Drive = {
  steps: [
    {
      name: 'Require approval and allow self-approval',
      run: (page, ctx) => setPolicy(page, ctx, true),
    },
    {
      name: 'Request approval for a scheduled post',
      run: async (page, ctx) => {
        await fillScheduledPost(page, ctx, text(ctx));
        await page.getByRole('button', { name: composeEn.compose_add_reply({}) }).click();
        await page
          .getByRole('textbox', { name: composeEn.compose_reply_label({ position: 1 }) })
          .fill(reply(ctx));
        await page.getByRole('button', { name: en.compose_request_approval({}) }).click();
        await expect(page).toHaveURL(/\/posts\/[^/]+$/);
        await expect(page.getByRole('heading', { name: postEn.approval_title({}) })).toBeVisible();
        await expect(page.getByRole('main')).toContainText(postEn.approval_state_open({}));
      },
    },
    {
      name: 'See the warnings before deciding',
      run: async (page) => {
        const note = page.getByRole('note').filter({ hasText: en.warning_title({}) });
        await expect(note).toContainText(en.warning_hidden({ count: 1 }));
        await expect(note).toContainText(en.warning_link_credentials({ host: HOST }));
        await note.scrollIntoViewIfNeeded();
      },
    },
    {
      name: 'See the reply on the post page before deciding',
      run: async (page, ctx) => {
        const part = page.getByRole('region', { name: postEn.item_reply({ position: 1 }) });
        await expect(part).toContainText(reply(ctx));
        await part.scrollIntoViewIfNeeded();
      },
    },
    {
      name: 'Approve it on the post page and read that it is not scheduled yet',
      run: async (page, ctx) => {
        await page.getByRole('button', { name: postEn.approval_approve({}) }).click();
        await expect(page.getByRole('main')).toContainText(postEn.approval_state_approved({}));
        await expect(decided(page, ctx)).toContainText(postEn.decided_unscheduled({}));
      },
    },
    {
      name: 'Schedule it at the approved time from the notice',
      run: async (page, ctx) => {
        const notice = decided(page, ctx);
        await notice.getByRole('button', { name: en.approval_schedule_approved({}) }).click();
        await expect(notice).toContainText(/Scheduled for .+10:30/);
        await expect(notice).not.toContainText(postEn.decided_unscheduled({}));
      },
    },
    {
      name: 'See it scheduled in the calendar',
      run: (page, ctx) => scheduledInCalendar(page, ctx, text(ctx)),
    },
  ],
  teardown: (page, ctx) => setPolicy(page, ctx, false),
};
