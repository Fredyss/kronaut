import * as en from '@kronaut/i18n/messages/en';
import * as settingsEn from '@kronaut/i18n/settings/messages/en';
import { expect, type Page } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { type Drive, url } from './support.ts';

const EXPORTS = '**/v1/workspaces/*/exports';

function exportItem(id: string, state: string, change: object = {}) {
  const now = Temporal.Now.instant();
  return {
    id: `wexp_${id}`,
    state,
    error: null,
    bytes: null,
    requestedBy: 'Ada Owner',
    createdAt: now.toString({ smallestUnit: 'millisecond' }),
    finishedAt: null,
    expiresAt: null,
    ...change,
  };
}

function finished() {
  const now = Temporal.Now.instant();
  const at = (hours: number) => now.add({ hours }).toString({ smallestUnit: 'millisecond' });
  return [
    exportItem('ready', 'ready', { bytes: 48_300_000, finishedAt: at(0), expiresAt: at(72) }),
    exportItem('full', 'failed', { error: 'no_space', finishedAt: at(0) }),
    exportItem('old', 'expired', { bytes: 48_300_000, finishedAt: at(-90), expiresAt: at(-18) }),
  ];
}

async function answerList(page: Page, items: () => readonly object[]): Promise<void> {
  await page.route(EXPORTS, (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({ json: { items: items() } })
      : route.fallback(),
  );
}

export const workspaceData: Drive = {
  steps: [
    {
      name: 'Open the page from the settings and read what an export holds',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/settings/account'));
        await page
          .getByRole('link', { name: settingsEn.settings_workspace_data_title({}) })
          .click();
        await expect(page.getByText(settingsEn.settings_workspace_data_personal({}))).toBeVisible();
        await expect(
          page.getByRole('button', { name: settingsEn.settings_workspace_data_make({}) }),
        ).toBeVisible();
      },
    },
    {
      name: 'See a finished, a failed and an expired export',
      run: async (page) => {
        await answerList(page, finished);
        await page.reload();
        await expect(page.getByText(/^48\.3 MB, available until /)).toBeVisible();
        await expect(
          page.getByText(settingsEn.settings_workspace_data_failed_no_space({})),
        ).toBeVisible();
        await expect(
          page.getByText(settingsEn.settings_workspace_data_expired({}), { exact: true }),
        ).toBeVisible();
      },
    },
    {
      name: 'Download one only after the password',
      run: async (page) => {
        await page.route('**/v1/auth/reauthenticate', (route) =>
          route.fulfill({ json: { reauthenticatedAt: Temporal.Now.instant().toString() } }),
        );
        await page
          .getByRole('button', { name: settingsEn.settings_workspace_data_download({}) })
          .click();
        await expect(page.getByText(settingsEn.settings_workspace_data_password({}))).toBeVisible();
        await page.getByLabel(en.login_password({}), { exact: true }).fill('any password');
        const download = page.waitForEvent('download');
        await page.getByRole('button', { name: en.approval_reauth_confirm({}) }).click();
        expect((await download).url()).toMatch(/\/exports\/wexp_ready\/file$/);
        await expect(page.getByRole('dialog')).toHaveCount(0);
      },
    },
    {
      name: 'Ask before deleting one',
      run: async (page) => {
        await page
          .getByRole('button', { name: settingsEn.settings_workspace_data_delete({}) })
          .click();
        await expect(
          page.getByRole('heading', { name: settingsEn.settings_workspace_data_delete_title({}) }),
        ).toBeVisible();
        await page
          .getByRole('button', { name: settingsEn.settings_workspace_data_keep({}) })
          .click();
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
      },
    },
  ],
};
