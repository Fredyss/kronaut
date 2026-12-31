import * as en from '@kronaut/i18n/messages/en';
import { expect, test } from '@playwright/test';
import { appUrl } from './env.ts';
import { expectFits, expectReadable, fill, NAME, routeChannels } from './long-names.ts';

const EMAIL = 'katarina.medvedovicova@bakeryandcoffeeroastersbratislava.example';
const AT = '2026-12-20T10:00:00.000Z';

test.beforeEach(({ page }) => page.setViewportSize({ width: 320, height: 900 }));

test('keeps a long e-mail address inside the account menu', async ({ page }) => {
  await fill(page, '**/v1/me', /^(email|displayName)$/, EMAIL);
  await page.goto(appUrl('/settings/tags'));
  await page.getByRole('button', { name: EMAIL }).click();
  const [name, email] = [0, 1].map((index) =>
    page.getByText(EMAIL, { exact: true }).nth(index + 1),
  );
  for (const part of [name, email]) if (part !== undefined) await expectReadable(part);
});

test('breaks a long e-mail address in the list of review links', async ({ page }) => {
  const link = { id: 'long', status: 'active', erased: false, inviteeName: null };
  const rights = { canComment: true, canDecide: true, postIds: ['p'], language: null };
  const dates = { expiresAt: '2099-01-01T10:00:00.000Z', createdAt: AT, lastUsedAt: null };
  const item = { ...link, ...rights, ...dates, inviteeEmail: EMAIL, revokedAt: null };
  await page.route('**/v1/workspaces/*/review-links', (route) =>
    route.fulfill({ json: { items: [item], nextCursor: null } }),
  );
  await page.goto(appUrl('/settings/review-links'));
  await expectFits(page.getByText(EMAIL, { exact: true }).locator('..'));
});

test('breaks a long name in the list of exports', async ({ page }) => {
  const item = { id: 'long', state: 'queued', error: null, bytes: null, requestedBy: NAME };
  const dates = { createdAt: AT, finishedAt: null, expiresAt: null };
  await page.route('**/v1/workspaces/*/exports', (route) =>
    route.fulfill({ json: { items: [{ ...item, ...dates }] } }),
  );
  await page.goto(appUrl('/settings/workspace-data'));
  await expectFits(page.getByText(NAME).locator('..'));
});

test('breaks a long channel name in the standing approvals of an agent', async ({ page }) => {
  const agent = { id: 'long', clientName: 'Agent', connectedAt: AT, lastUsedAt: null };
  const reach = { paused: false, scopes: [], resourceScope: 'workspace', access: null };
  const standing = {
    id: 'long',
    grantId: 'long',
    channelId: 'ch0',
    paused: false,
    revokedAt: null,
  };
  const limits = { dailyCap: 1, used: 0, windowStart: AT, windowEnd: '2099-01-01T10:00:00.000Z' };
  await routeChannels(page, [{}]);
  await page.route('**/v1/workspaces/*/agent-auth/connected', (route) =>
    route.fulfill({ json: { items: [{ ...agent, ...reach, userId: 'u', userName: 'Ada' }] } }),
  );
  await page.route('**/v1/workspaces/*/standing-approvals?*', (route) =>
    route.fulfill({ json: { items: [{ ...standing, ...limits }] } }),
  );
  await page.goto(appUrl('/settings/api-keys'));
  await expectFits(page.getByText(NAME, { exact: true }).locator('..'));
});

test("breaks long names on the client's review page", async ({ page }) => {
  const session = { inviteeName: NAME, canComment: true, canDecide: false, language: null };
  const rest = { expiresAt: '2099-01-01T10:00:00Z', locked: false, verifiedUntil: null };
  const doc = { type: 'doc', content: [{ type: 'paragraph' }] };
  const items = [{ role: 'main', doc, media: [], delayMinutes: null }];
  const channel = { id: 'd', channelName: NAME, network: 'bluesky', publishType: 'post', items };
  const destinations = [{ ...channel, state: 'draft', scheduledAt: null, remoteUrl: null }];
  const when = { scheduleLocal: '2099-01-01T09:30:00', scheduleTz: 'Europe/Bratislava' };
  const author = { kind: 'reviewer', name: NAME, userId: null, reviewLinkId: 'r' };
  const comment = { id: 'c', postId: 'p', parentId: null, body: 'Hi', postVersion: 1 };
  const answers = {
    session: { ...session, ...rest, postIds: ['p'] },
    posts: { items: [{ id: 'p', ...when, destinations, approval: null }] },
    'posts/p/comments': {
      items: [{ ...comment, author, verified: false, createdAt: AT }],
      nextCursor: null,
    },
  };
  for (const [path, json] of Object.entries(answers))
    await page.route(`**/v1/review/${path}*`, (route) => route.fulfill({ json }));
  await page.goto(appUrl('/review'));
  await expect(page.getByText(en.provider_bluesky({}))).toBeVisible();
  for (const index of [0, 1, 2]) await expectReadable(page.getByText(NAME).nth(index));
  const dot = page.locator('h3 > span[aria-hidden]');
  expect((await dot.boundingBox())?.width).toBe(8);
  await expectFits(page.locator('body'));
});
