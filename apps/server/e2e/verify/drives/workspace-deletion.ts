import * as en from '@kronaut/i18n/messages/en';
import * as settingsEn from '@kronaut/i18n/settings/messages/en';
import * as workspaceEn from '@kronaut/i18n/workspace/messages/en';
import { expect, type Page } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { OWNER } from '../../env.ts';
import { type Drive, url } from './support.ts';

interface Me {
  readonly workspaces: readonly { readonly id: string; readonly name: string }[];
}

async function closeInBrowser(page: Page): Promise<void> {
  const deleteAfter = Temporal.Now.instant()
    .add({ hours: 7 * 24 })
    .toString({ smallestUnit: 'millisecond' });
  let closed = false;
  await page.route('**/v1/me', async (route) => {
    const response = await route.fetch();
    const me = (await response.json()) as Me;
    const [first] = me.workspaces;
    if (!closed || first === undefined) return await route.fulfill({ response, json: me });
    const closedWorkspaces = [{ id: first.id, name: first.name, deleteAfter }];
    await route.fulfill({ response, json: { ...me, workspaces: [], closedWorkspaces } });
  });
  await page.route('**/v1/workspaces/*/deletion', async (route) => {
    closed = true;
    await route.fulfill({ json: { deleteAfter } });
  });
  await page.route('**/v1/me/closed-workspaces/*/undo-deletion', async (route) => {
    closed = false;
    await route.fulfill({ json: { canceledPosts: 3, evergreenPosts: 1 } });
  });
}

export const workspaceDeletion: Drive = {
  steps: [
    {
      name: 'Read what deleting the workspace does',
      run: async (page, ctx) => {
        await closeInBrowser(page);
        await page.goto(url(ctx, '/settings/workspace-data'));
        await page.getByRole('button', { name: workspaceEn.workspace_deletion_open({}) }).click();
        const dialog = page.getByRole('dialog');
        await expect(dialog.getByText(workspaceEn.workspace_deletion_gone({}))).toBeVisible();
        await expect(
          dialog.getByRole('button', { name: workspaceEn.workspace_deletion_open({}) }),
        ).toBeDisabled();
      },
    },
    {
      name: 'Type its name and see it closed on the account page',
      run: async (page) => {
        const dialog = page.getByRole('dialog');
        await dialog.getByRole('textbox').fill(OWNER.workspace);
        await dialog.getByRole('button', { name: workspaceEn.workspace_deletion_open({}) }).click();
        await expect(page).toHaveURL(/\/settings\/account$/);
        await expect(
          page.getByRole('region', { name: settingsEn.settings_closed_title({}) }),
        ).toBeVisible();
      },
    },
    {
      name: 'Be told that no workspace is open',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/'));
        await expect(page.getByRole('heading', { name: en.no_workspace_title({}) })).toBeVisible();
        await page.getByRole('link', { name: en.no_workspace_account({}) }).click();
      },
    },
    {
      name: 'Undo the deletion and read what stays canceled',
      run: async (page) => {
        await page.getByRole('button', { name: settingsEn.settings_closed_undo({}) }).click();
        await page
          .getByRole('button', { name: settingsEn.settings_closed_undo_confirm({}) })
          .click();
        await expect(
          page.getByText(settingsEn.settings_closed_canceled({ count: 3 })),
        ).toBeVisible();
        await expect(page.getByRole('link', { name: en.calendar_title({}) })).toBeVisible();
      },
    },
  ],
};
