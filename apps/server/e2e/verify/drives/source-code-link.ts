import * as settingsEn from '@kronaut/i18n/settings/messages/en';
import { expect } from '@playwright/test';
import { DEFAULT_SOURCE_URL } from '../../../src/base/config/config.ts';
import { type Drive, url } from './support.ts';

export const sourceCodeLink: Drive = {
  steps: [
    {
      name: 'See the source code link under Settings',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/settings/account'));
        const link = page.getByRole('link', { name: settingsEn.settings_source_code_link({}) });
        await expect(link).toBeVisible();
        await expect(link).toHaveAttribute('href', DEFAULT_SOURCE_URL);
      },
    },
  ],
};
