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

test('breaks long names in the lists of agents and API keys', async ({ page }) => {
  const reach = { scopes: [], resourceScope: 'workspace', access: null };
  const owner = { sponsorId: 'other', sponsorName: NAME, lastUsedAt: null, ...reach };
  const agent = { id: 'long', clientName: 'Agent', connectedAt: AT, paused: false, ...owner };
  const key = { id: 'key', name: 'Key', status: 'active', tokenPrefix: null, ...owner };
  const dates = { createdAt: AT, expiresAt: '2099-01-01T10:00:00.000Z', revokedAt: null };
  const standing = { id: 'long', grantId: 'long', channelId: 'ch0', paused: false };
  const limits = { dailyCap: 1, used: 0, windowStart: AT, windowEnd: '2099-01-01T10:00:00.000Z' };
  await routeChannels(page, [{}]);
  const answers = {
    'agent-auth/connected': [agent],
    grants: [{ ...key, ...dates }],
    'standing-approvals': [{ ...standing, ...limits, revokedAt: null }],
  };
  for (const [path, items] of Object.entries(answers))
    await page.route(`**/v1/workspaces/*/${path}*`, (route) =>
      route.fulfill({ json: { items, nextCursor: null } }),
    );
  await page.goto(appUrl('/settings/api-keys'));
  const names = page.getByText(NAME);
  await expect(names).toHaveCount(3);
  for (const index of [0, 1, 2]) await expectReadable(names.nth(index));
});

test('breaks long names where a person allows an agent', async ({ page }) => {
  const client = { name: NAME, verifiedHost: null };
  const described = { client, redirectHost: 'agent.example', loopback: false, errorUrl: null };
  const scopes = { offeredScopes: ['posts:read'], checkedScopes: ['posts:read'] };
  const workspace = { id: 'long', name: NAME };
  await page.route('**/v1/workspaces/*/agent-auth/request*', (route) =>
    route.fulfill({
      json: { ...described, ...scopes, workspace, denyUrl: 'https://agent.example/' },
    }),
  );
  const asked = new URLSearchParams({
    client_id: 'kc_1',
    redirect_uri: 'https://agent.example/cb',
    resource: appUrl('/v1/workspaces/long/mcp'),
    response_type: 'code',
    code_challenge: 'c'.repeat(43),
    code_challenge_method: 'S256',
    state: '1',
    scope: 'posts:read',
  });
  await page.goto(appUrl(`/agent-auth/authorize?${asked}`));
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toContainText(NAME);
  await expectReadable(title);
  await expectFits(page.locator('body'));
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
