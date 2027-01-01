import * as composeEn from '@kronaut/i18n/compose/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import * as postEn from '@kronaut/i18n/post/messages/en';
import { expect, type Page, test } from '@playwright/test';
import { appUrl, CHANNEL } from './env.ts';
import { expectFits, expectInside, expectReadable, NAME, routeChannels } from './long-names.ts';

const DOC = {
  type: 'doc',
  content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Starter' }] }],
};
const BEST = {
  timezone: 'Europe/Bratislava',
  measure: 'views',
  posts: 31,
  postsNeeded: 20,
  times: [
    { days: 'weekdays', hour: 18, minute: 0, posts: 12, ratio: 2, nextAt: '2099-01-05T17:00:00Z' },
  ],
};

const TIKTOK = { id: 'tt', provider: 'tiktok', needsConsent: true };

async function openComposer(page: Page, change: object = {}, other = TIKTOK): Promise<void> {
  const text = { id: 'text', name: NAME.slice(0, 60), channelCount: 1, doc: DOC };
  const signature = { id: text.id, name: text.name, doc: DOC };
  const more = { savedTextId: text.id, channelSettings: [] };
  await routeChannels(page, [{ signature, insights: true, ...change }, other]);
  const answers = {
    brands: { items: [{ id: 'long', name: NAME, slug: 'long', archivedAt: null }] },
    groups: { items: [{ id: 'long', name: NAME, channelIds: ['ch0', 'tt'], ...more }] },
    'saved-texts': { items: [text] },
    'channels/*/metrics': { followers: [], before: null, bestTimes: BEST },
    'channels/*/queue': { slots: [], timezone: null, upcoming: [] },
  };
  for (const [path, json] of Object.entries(answers))
    await page.route(`**/v1/workspaces/*/${path}*`, (route) => route.fulfill({ json }));
  await page.route('**/v1/workspaces/*/channels/tt/metrics*', (route) =>
    route.fulfill({ json: { followers: [], before: null, bestTimes: { ...BEST, times: [] } } }),
  );
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(appUrl('/compose'));
  await expect(
    page.getByRole('button', { name: composeEn.compose_group_add_of({ name: NAME }) }),
  ).toBeVisible();
}

test('keeps a long brand and group name of the composer on a small phone', async ({ page }) => {
  await openComposer(page);
  await expectReadable(page.getByRole('heading', { name: NAME }));
  const all = page.getByRole('button', {
    name: composeEn.compose_brand_select_all_of({ name: NAME }),
  });
  await expectReadable(all);
  expect((await all.boundingBox())?.height).toBeLessThan(25);
  const group = page.getByRole('button', { name: composeEn.compose_group_add_of({ name: NAME }) });
  await expectInside(group);
  await expect(group).toHaveCSS('text-overflow', 'ellipsis');
  await page.getByRole('textbox', { name: composeEn.compose_text_label({}) }).fill('Hello');
  await group.click();
  await expectReadable(page.getByText(composeEn.compose_starter_ask({ name: NAME })));
});

test('keeps long names in the content and the time of a post on a small phone', async ({
  page,
}) => {
  await openComposer(page);
  await page.getByRole('checkbox', { name: NAME }).first().check();
  await page.getByRole('checkbox', { name: NAME }).nth(1).check();
  await expectReadable(page.getByText(en.tiktok_panel_title({ channel: NAME })));
  await page.getByRole('tab', { name: NAME }).first().click();
  await expectReadable(
    page.getByRole('button', { name: composeEn.compose_customize({ channel: NAME }) }),
  );
  const signature = composeEn.compose_add_signature({ name: NAME.slice(0, 60) });
  await expectReadable(page.getByText(signature));
  expect((await page.getByLabel(signature).boundingBox())?.width).toBe(16);
  await page.getByRole('button', { name: composeEn.compose_out_label({}) }).click();
  await page.getByRole('radio', { name: en.compose_schedule({}) }).check();
  const lines = page.getByRole('list', { name: en.best_times_title({}) }).getByText(NAME);
  await expect(lines).toHaveCount(2);
  for (const index of [0, 1]) await expectReadable(lines.nth(index));
  await expectReadable(page.getByText(en.compose_queue_empty({ channel: NAME })).first());
});

test('breaks a long channel name in the reasons why a post was not saved', async ({ page }) => {
  await openComposer(page);
  await page.route('**/v1/workspaces/*/posts', (route) => {
    const details = [{ path: 'body.destinations.0.accountId', code: 'invalid' }];
    return route.fulfill({
      status: 422,
      json: { error: { code: 'unprocessable', message: 'x', requestId: 'r', details } },
    });
  });
  await page.getByRole('textbox', { name: composeEn.compose_text_label({}) }).fill('Hello');
  await page.getByRole('checkbox', { name: NAME }).first().check();
  await page
    .getByRole('button', { name: en.compose_publish_now({}) })
    .last()
    .click();
  await expectReadable(page.getByRole('alert').getByText(NAME));
});

test('breaks a long channel name in the counter of a text', async ({ page }) => {
  await openComposer(page, {}, { ...TIKTOK, provider: 'bluesky', needsConsent: false });
  await page.getByRole('textbox', { name: composeEn.compose_text_label({}) }).fill('Hello');
  for (const index of [0, 1]) await page.getByRole('checkbox', { name: NAME }).nth(index).check();
  const counters = page.getByRole('listitem').filter({ hasText: /\d\/300$/ });
  await expect(counters).toHaveCount(2);
  for (const index of [0, 1]) {
    await expect(counters.nth(index)).toContainText(NAME);
    await expectReadable(counters.nth(index));
  }
});

test('breaks a long channel name in the reasons why a channel is off', async ({ page }) => {
  await openComposer(page, { status: 'needs_reauth' });
  const reason = page.getByText(en.channel_status_needs_reauth({}), { exact: true }).locator('..');
  await expectReadable(reason);
});

test('keeps long names of a post inside a small phone', async ({ page }) => {
  await page.goto(appUrl('/compose'));
  await page.getByRole('textbox', { name: composeEn.compose_text_label({}) }).fill('Long names');
  await page.getByRole('checkbox', { name: CHANNEL.displayName }).check();
  await page.getByRole('radio', { name: composeEn.compose_keep_draft({}) }).check();
  await page.getByRole('button', { name: en.compose_save_draft({}) }).click();
  await expect(page).toHaveURL(/\/posts\/[^/]+$/);

  const author = { kind: 'member', name: NAME, userId: 'u', reviewLinkId: null };
  const comment = { id: 'c', postId: 'p', parentId: null, body: 'Hi', postVersion: 1, author };
  const comments = [{ ...comment, verified: null, createdAt: '2026-12-20T10:00:00.000Z' }];
  const covering = ['one', 'two'];
  await page.route('**/v1/workspaces/*/posts/*/comments*', (route) =>
    route.fulfill({ json: { items: comments, nextCursor: null } }),
  );
  await page.route('**/v1/workspaces/*/standing-approvals?*', (route) =>
    route.fulfill({ json: { items: covering.map((id) => ({ id })) } }),
  );
  await page.route(/\/v1\/workspaces\/[^/]+\/posts\/[^/]+$/, async (route) => {
    const response = await route.fetch();
    const post = (await response.json()) as { destinations: readonly object[] };
    const destinations = covering.map((id, index) => ({
      ...post.destinations[0],
      id,
      accountId: `ch${index}`,
      standingApprovalId: id,
    }));
    await route.fulfill({ response, json: { ...post, destinations, evergreen: 'active' } });
  });
  const copies = [{ channelId: 'ch0', slotAt: '2026-12-20T10:00:00.000Z', copyPostId: null }];
  await page.route('**/v1/workspaces/*/posts/*/evergreen', (route) =>
    route.fulfill({ json: { state: 'active', stateReason: null, recent: copies } }),
  );
  await routeChannels(page, [{}, {}]);
  await page.setViewportSize({ width: 320, height: 900 });
  await page.reload();
  const row = page.getByText('Hi', { exact: true }).locator('..');
  await expectReadable(row.getByText(NAME, { exact: true }));
  const copied = page.getByRole('heading', { name: postEn.evergreen_copies({}) }).locator('..');
  await expectReadable(copied.getByRole('listitem').filter({ hasText: NAME }));
  await page.getByRole('link', { name: en.post_action_edit({}) }).click();
  const dialog = page.getByRole('dialog', { name: en.post_edit_title({}) });
  await dialog
    .getByRole('button', { name: /\b(goes out|draft)\b/i })
    .first()
    .click();
  const revoke = dialog.getByRole('button', {
    name: en.standing_revoke_named({ channel: NAME }),
  });
  await expectFits(revoke.first());
});
