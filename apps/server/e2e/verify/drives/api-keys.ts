import * as integrationsEn from '@kronaut/i18n/integrations/messages/en';
import { expect } from '@playwright/test';
import { type Drive, type DriveContext, url } from './support.ts';

const name = (ctx: DriveContext) => `Verify key ${ctx.run}`;

export const apiKeys: Drive = {
  steps: [
    {
      name: 'Open the create dialog',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/settings/api-keys'));
        await page
          .getByRole('button', { name: integrationsEn.integrations_api_keys_add({}) })
          .click();
        await expect(
          page.getByRole('dialog', { name: integrationsEn.integrations_api_keys_add({}) }),
        ).toBeVisible();
      },
    },
    {
      name: 'Create a read-only key and see its secret once',
      run: async (page, ctx) => {
        const dialog = page.getByRole('dialog', {
          name: integrationsEn.integrations_api_keys_add({}),
        });
        await dialog
          .getByRole('textbox', { name: integrationsEn.integrations_api_keys_name({}) })
          .fill(name(ctx));
        await dialog
          .getByRole('checkbox', {
            name: integrationsEn.integrations_api_keys_scope_posts_read({}),
          })
          .check();
        await dialog
          .getByRole('button', { name: integrationsEn.integrations_api_keys_create({}) })
          .click();
        const secret = page.getByRole('dialog', {
          name: integrationsEn.integrations_api_keys_token_title({}),
          exact: true,
        });
        await expect(secret.getByRole('status')).not.toBeEmpty();
        await secret
          .getByRole('button', { name: integrationsEn.integrations_secret_done({}) })
          .click();
        await expect(secret).toHaveCount(0);
      },
    },
    {
      name: 'See the key active in the list',
      run: async (page, ctx) => {
        const row = page.getByRole('listitem').filter({ hasText: name(ctx) });
        await expect(row).toContainText(integrationsEn.integrations_api_keys_status_active({}));
      },
    },
    {
      name: 'Revoke the key after confirming',
      run: async (page, ctx) => {
        await page
          .getByRole('button', {
            name: integrationsEn.integrations_api_keys_revoke_named({ name: name(ctx) }),
          })
          .click();
        await page
          .getByRole('alertdialog')
          .getByRole('button', { name: integrationsEn.integrations_api_keys_revoke({}) })
          .click();
        const row = page.getByRole('listitem').filter({ hasText: name(ctx) });
        await expect(row).toContainText(integrationsEn.integrations_api_keys_status_revoked({}));
      },
    },
    {
      name: 'Find the link that adds Kronaut to Claude',
      run: async (page) => {
        await page
          .getByRole('button', {
            name: integrationsEn.integrations_agent_claude_app({}),
            exact: true,
          })
          .click();
        const link = page.getByRole('link', {
          name: integrationsEn.integrations_agent_add_to_claude({}),
        });
        await expect(link).toHaveAttribute('href', /[?&]connectorUrl=http[^&]+%2Fmcp$/);
        await link.scrollIntoViewIfNeeded();
      },
    },
  ],
};
