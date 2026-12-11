import { createHash, randomBytes } from 'node:crypto';
import * as integrationsEn from '@kronaut/i18n/integrations/messages/en';
import { expect, type Page } from '@playwright/test';
import { type Drive, type DriveContext, url } from './support.ts';

const APP_REDIRECT = 'https://chat.example.test/callback';
const LOOPBACK_REDIRECT = 'http://127.0.0.1:43117/callback';
const STATE = '12345678901234567890';
const VERIFIER = randomBytes(32).toString('base64url');
const CHALLENGE = createHash('sha256').update(VERIFIER).digest('base64url');

const clientName = (ctx: DriveContext) => `Verify agent ${ctx.run}`;
const clients = new Map<string, string>();

async function workspaceId(page: Page, ctx: DriveContext): Promise<string> {
  const me = await page.request.get(url(ctx, '/v1/me'));
  const body = (await me.json()) as { workspaces: { id: string }[] };
  return body.workspaces[0]?.id ?? '';
}

async function register(page: Page, ctx: DriveContext, redirect: string): Promise<string> {
  const response = await page.request.post(url(ctx, '/v1/agent-auth/register'), {
    data: { client_name: clientName(ctx), redirect_uris: [redirect] },
  });
  expect(response.status()).toBe(201);
  return ((await response.json()) as { client_id: string }).client_id;
}

async function openConsent(page: Page, ctx: DriveContext, clientId: string, redirect: string) {
  const resource = url(ctx, `/v1/workspaces/${await workspaceId(page, ctx)}/mcp`);
  const search = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirect,
    resource,
    scope: 'posts:read posts:draft',
    state: STATE,
    code_challenge: CHALLENGE,
    code_challenge_method: 'S256',
  });
  await page.goto(url(ctx, `/agent-auth/authorize?${search}`));
}

export const agentConsent: Drive = {
  steps: [
    {
      name: 'Open the consent page for a registered app',
      run: async (page, ctx) => {
        clients.set(ctx.run, await register(page, ctx, APP_REDIRECT));
        await openConsent(page, ctx, clients.get(ctx.run) ?? '', APP_REDIRECT);
        await expect(page.getByRole('heading', { level: 1 })).toContainText(clientName(ctx));
        await expect(
          page.getByText(integrationsEn.integrations_consent_unverified({})),
        ).toBeVisible();
        const read = page.getByRole('checkbox', { name: /posts:read/ });
        await expect(read).toBeChecked();
        await expect(read).toBeDisabled();
        await expect(page.getByRole('checkbox', { name: /posts:draft/ })).toBeChecked();
      },
    },
    {
      name: 'Allow and land back at the app with a code and the same state',
      run: async (page, ctx) => {
        await page.route(`${APP_REDIRECT}?**`, (route) =>
          route.fulfill({ contentType: 'text/plain', body: 'Back at the app' }),
        );
        await page
          .getByRole('button', { name: integrationsEn.integrations_consent_allow({}) })
          .click();
        await page.waitForURL(`${APP_REDIRECT}?**`);
        const back = new URL(page.url());
        expect(back.searchParams.get('state')).toBe(STATE);
        const token = await page.request.post(url(ctx, '/v1/agent-auth/token'), {
          form: {
            grant_type: 'authorization_code',
            client_id: clients.get(ctx.run) ?? '',
            code: back.searchParams.get('code') ?? '',
            redirect_uri: APP_REDIRECT,
            code_verifier: VERIFIER,
          },
        });
        expect(token.status()).toBe(200);
      },
    },
    {
      name: 'See the agent under Connected agents',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/settings/api-keys'));
        const row = page.getByRole('listitem').filter({ hasText: clientName(ctx) });
        await expect(row).toContainText(integrationsEn.integrations_connected_by_you({}));
        await row.scrollIntoViewIfNeeded();
      },
    },
    {
      name: 'Revoke the agent after confirming',
      run: async (page, ctx) => {
        await page
          .getByRole('button', {
            name: integrationsEn.integrations_connected_revoke_named({ name: clientName(ctx) }),
          })
          .click();
        await page
          .getByRole('alertdialog')
          .getByRole('button', { name: integrationsEn.integrations_api_keys_revoke({}) })
          .click();
        await expect(page.getByRole('listitem').filter({ hasText: clientName(ctx) })).toHaveCount(
          0,
        );
      },
    },
    {
      name: 'Warn when the app runs on this computer',
      run: async (page, ctx) => {
        const clientId = await register(page, ctx, LOOPBACK_REDIRECT);
        await openConsent(page, ctx, clientId, LOOPBACK_REDIRECT);
        await expect(page.getByRole('note')).toHaveText(
          integrationsEn.integrations_consent_loopback({ host: '127.0.0.1:43117' }),
        );
      },
    },
    {
      name: 'Stop on the error page for an app Kronaut does not know',
      run: async (page, ctx) => {
        await openConsent(page, ctx, `unknown-${ctx.run}`, APP_REDIRECT);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
          integrationsEn.integrations_consent_error_title({}),
        );
        await expect(page.getByRole('alert')).toHaveText(
          integrationsEn.integrations_consent_error_unknown_client({}),
        );
      },
    },
  ],
};
