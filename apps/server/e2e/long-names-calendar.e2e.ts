import * as calendarEn from '@kronaut/i18n/calendar/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { expect, test } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { appUrl, TIME_ZONE } from './env.ts';
import { expectFits, expectInside, expectReadable, NAME, routeChannels } from './long-names.ts';

for (const width of [320, 768])
  test(`keeps long names in the filters of the calendar at ${width} px`, async ({ page }) => {
    const item = { id: 'long', name: NAME };
    const answers = {
      tags: { ...item, color: 'red' },
      brands: { ...item, slug: 'long', archivedAt: null },
      groups: { ...item, channelIds: [], channelSettings: [], savedTextId: null },
    };
    for (const [path, json] of Object.entries(answers))
      await page.route(`**/v1/workspaces/*/${path}`, (route) =>
        route.fulfill({ json: { items: [json] } }),
      );
    await page.setViewportSize({ width, height: 900 });
    await page.goto(appUrl('/'));
    const filter = page.getByLabel(calendarEn.calendar_tag_filter({}));
    await expect(page.getByRole('option', { name: NAME })).toHaveCount(3);
    await expectInside(filter);
    await expectFits(page.locator('body'));
  });

test('breaks long channel names in the notice after a post is moved', async ({ page }) => {
  const date = Temporal.Now.plainDateISO(TIME_ZONE).add({ days: 3 });
  const at = date.toZonedDateTime({ timeZone: TIME_ZONE, plainTime: '09:30' }).toInstant();
  const sent = { publishedAt: null, remoteUrl: null, lastErrorCode: null, customized: false };
  const destinations = [0, 1].map((index) => ({
    ...sent,
    id: `d${index}`,
    accountId: `ch${index}`,
    provider: 'bluesky',
    publishType: 'post',
    state: 'scheduled',
    scheduledAt: at.toString(),
    standingApprovalId: `s${index}`,
  }));
  const time = {
    scheduleMode: 'instant',
    scheduleLocal: `${date}T09:30:00`,
    scheduleTz: TIME_ZONE,
  };
  const shown = { excerpt: 'Moved', title: null, thumbnail: null, mediaCount: 0, tags: [] };
  const state = { publishSummary: 'scheduled', approval: null, updatedAt: at.toString() };
  const post = { id: 'long', version: 1, ...time, ...shown, ...state, destinations };
  await routeChannels(page, [{}, {}]);
  await page.route(/\/v1\/workspaces\/[^/]+\/(posts|calendar)(\/long.*)?(\?.*)?$/, (route) =>
    route.fulfill({
      json: /\/long/.test(route.request().url()) ? post : { items: [post], nextCursor: null },
    }),
  );
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(appUrl(`/?view=day&date=${date}`));
  await page.getByRole('link', { name: /Moved/ }).first().focus();
  await page.keyboard.press('Shift+ArrowRight');
  const revoke = page.getByRole('button', { name: en.standing_revoke_named({ channel: NAME }) });
  await expect(revoke).toHaveCount(2);
  await expectReadable(revoke.first());
});
