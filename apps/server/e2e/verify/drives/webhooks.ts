import * as integrationsEn from '@kronaut/i18n/integrations/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { expect, type Page } from '@playwright/test';
import { type Drive, type DriveContext, url } from './support.ts';

const before = (ctx: DriveContext) => `before-${ctx.run}.example.com`;
const after = (ctx: DriveContext) => `after-${ctx.run}.example.com`;

function editDialog(page: Page) {
  return page.getByRole('dialog', { name: integrationsEn.integrations_webhooks_edit_title({}) });
}

async function closeSecret(page: Page): Promise<void> {
  const secret = page.getByRole('dialog', {
    name: integrationsEn.integrations_webhooks_secret_title({}),
  });
  await expect(secret).toContainText('whsec_');
  await secret.getByRole('button', { name: integrationsEn.integrations_secret_done({}) }).click();
  await expect(secret).toHaveCount(0);
}

export const webhooks: Drive = {
  steps: [
    {
      name: 'Add an endpoint and see its secret once',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/settings/webhooks'));
        const add = integrationsEn.integrations_webhooks_add({});
        await page.getByRole('button', { name: add }).click();
        const dialog = page.getByRole('dialog', { name: add });
        await dialog
          .getByRole('textbox', { name: integrationsEn.integrations_webhooks_url({}) })
          .fill(`https://${before(ctx)}/in`);
        await dialog
          .getByRole('checkbox', {
            name: integrationsEn.integrations_webhooks_event_post_approved({}),
          })
          .check();
        await dialog.getByRole('button', { name: en.settings_save({}) }).click();
        await closeSecret(page);
      },
    },
    {
      name: 'Type a new address and read what it does to the secret',
      run: async (page, ctx) => {
        await page
          .getByRole('button', {
            name: integrationsEn.integrations_webhooks_edit_named({ host: before(ctx) }),
          })
          .click();
        await editDialog(page)
          .getByRole('textbox', { name: integrationsEn.integrations_webhooks_url({}) })
          .fill(`https://${after(ctx)}/in`);
        await expect(editDialog(page)).toContainText(
          integrationsEn.integrations_webhooks_url_new_secret({}),
        );
      },
    },
    {
      name: 'Save it and see the new secret',
      run: async (page) => {
        await editDialog(page)
          .getByRole('button', { name: en.settings_save({}) })
          .click();
        await expect(
          page.getByRole('dialog', { name: integrationsEn.integrations_webhooks_secret_title({}) }),
        ).toContainText('whsec_');
      },
    },
    {
      name: 'Delete the endpoint',
      run: async (page, ctx) => {
        await closeSecret(page);
        await page
          .getByRole('button', {
            name: integrationsEn.integrations_webhooks_delete_named({ host: after(ctx) }),
          })
          .click();
        await page
          .getByRole('alertdialog')
          .getByRole('button', { name: integrationsEn.integrations_webhooks_delete({}) })
          .click();
        await expect(page.getByText(after(ctx))).toHaveCount(0);
      },
    },
  ],
};
