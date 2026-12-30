import { randomUUID } from 'node:crypto';
import * as reviewEn from '@kronaut/i18n/review/messages/en';
import * as settingsEn from '@kronaut/i18n/settings/messages/en';
import { expect, type Page } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { CHANNEL } from '../../env.ts';
import { type Drive, type DriveContext, url } from './support.ts';

const postText = (ctx: DriveContext) => `Verify review ${ctx.run}`;
const commentText = (ctx: DriveContext) => `Swap the photo ${ctx.run}`;
const replyText = (ctx: DriveContext) => `Verify later ${ctx.run}`;
const address = (ctx: DriveContext) => `client-${ctx.run}@outside.test`;
const tokens = new Map<string, string>();
const postIds = new Map<string, string>();
const DELAY = /1 hr 30 min after the part before/;

function doc(text: string) {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

async function write(page: Page, ctx: DriveContext, path: string, data: unknown) {
  const response = await page.request.post(url(ctx, path), {
    data,
    headers: { origin: new URL(ctx.baseUrl).origin, 'idempotency-key': randomUUID() },
  });
  expect(response.status(), await response.text()).toBe(201);
  return (await response.json()) as Record<string, unknown>;
}

async function read<T>(page: Page, ctx: DriveContext, path: string): Promise<T> {
  const response = await page.request.get(url(ctx, path));
  expect(response.status()).toBe(200);
  return (await response.json()) as T;
}

async function makeLink(page: Page, ctx: DriveContext): Promise<string> {
  const me = await read<{ workspaces: { id: string }[] }>(page, ctx, '/v1/me');
  const ws = `/v1/workspaces/${me.workspaces[0]?.id ?? ''}`;
  const channels = await read<{ items: { id: string; displayName: string }[] }>(
    page,
    ctx,
    `${ws}/channels`,
  );
  const channel = channels.items.find((item) => item.displayName === CHANNEL.displayName);
  const post = await write(page, ctx, `${ws}/posts`, {
    items: [
      { doc: doc(postText(ctx)) },
      { role: 'thread', doc: doc(replyText(ctx)), delayMinutes: 90 },
    ],
    destinations: [{ accountId: channel?.id, publishType: 'post' }],
  });
  postIds.set(ctx.run, String(post.id));
  const expiresAt = Temporal.Now.instant()
    .add({ hours: 24 * 7 })
    .toString();
  const link = await write(page, ctx, `${ws}/review-links`, {
    postIds: [post.id],
    inviteeEmail: address(ctx),
    inviteeName: 'Clara',
    canComment: true,
    expiresAt,
  });
  return String(link.token);
}

export const reviewPage: Drive = {
  steps: [
    {
      name: 'Open a review link as its invitee',
      run: async (page, ctx) => {
        tokens.set(ctx.run, await makeLink(page, ctx));
        await page.goto(url(ctx, `/review#${tokens.get(ctx.run) ?? ''}`));
        await expect(page.getByRole('heading', { name: reviewEn.review_title({}) })).toBeVisible();
        await expect(page.getByText(postText(ctx))).toBeVisible();
        await expect(page.getByText(CHANNEL.displayName)).toBeVisible();
        await expect(page.getByText(replyText(ctx))).toBeVisible();
        await expect(page.getByText(DELAY)).toBeVisible();
        expect(new URL(page.url()).hash).toBe('');
      },
    },
    {
      name: 'Comment on the post',
      run: async (page, ctx) => {
        await page
          .getByRole('textbox', { name: reviewEn.review_comment_label({}) })
          .fill(commentText(ctx));
        await page.getByRole('button', { name: reviewEn.review_comment_submit({}) }).click();
        await expect(page.getByText(commentText(ctx))).toBeVisible();
      },
    },
    {
      name: 'Switch the page to Slovak',
      run: async (page) => {
        await page.getByRole('combobox', { name: reviewEn.review_language({}) }).selectOption('sk');
        await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(
          reviewEn.review_title({}),
        );
      },
    },
    {
      name: 'See the same delay on the post page',
      run: async (page, ctx) => {
        await page.goto(url(ctx, `/posts/${postIds.get(ctx.run) ?? ''}`));
        await expect(page.getByText(replyText(ctx))).toBeVisible();
        await expect(page.getByText(DELAY)).toBeVisible();
      },
    },
    {
      name: 'Read what erasing the reviewer does',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/settings/review-links'));
        const row = page.getByRole('listitem').filter({ hasText: address(ctx) });
        await row
          .getByRole('button', { name: settingsEn.settings_erase_reviewer_open({}) })
          .click();
        const dialog = page.getByRole('dialog');
        await expect(dialog.getByText(settingsEn.settings_erase_reviewer_votes({}))).toBeVisible();
      },
    },
    {
      name: 'Erase the reviewer and see the link without a name',
      run: async (page, ctx) => {
        await page
          .getByRole('dialog')
          .getByRole('button', { name: settingsEn.settings_erase_reviewer_confirm({}) })
          .click();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(page.getByText(address(ctx))).toHaveCount(0);
        await expect(
          page.getByText(settingsEn.settings_review_links_erased({})).first(),
        ).toBeVisible();
      },
    },
  ],
};
