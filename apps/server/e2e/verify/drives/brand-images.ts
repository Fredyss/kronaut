import * as composeEn from '@kronaut/i18n/compose/messages/en';
import * as mediaEn from '@kronaut/i18n/media/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import * as settingsEn from '@kronaut/i18n/settings/messages/en';
import { expect, type Page } from '@playwright/test';
import { type Drive, type DriveContext, url } from './support.ts';

const brand = (ctx: DriveContext) => `Verify brand ${ctx.run}`;
const headline = (ctx: DriveContext) => `Verify headline ${ctx.run}`;
const changed = (ctx: DriveContext) => `Verify change ${ctx.run}`;

const DOWNLOAD = /[?&]name=[^&]+&sig=/;

async function logoFile(page: Page) {
  const buffer = await page.getByRole('heading', { level: 1 }).screenshot();
  return { name: 'logo.png', mimeType: 'image/png', buffer };
}

function dialog(page: Page) {
  return page.getByRole('dialog', { name: mediaEn.media_brand_make({}) });
}

function panel(page: Page) {
  return page.getByRole('dialog', { name: mediaEn.media_kind_image({}) });
}

async function makeImage(page: Page, text: string): Promise<void> {
  const form = dialog(page);
  await form
    .getByRole('textbox', { name: mediaEn.media_brand_text_headline({}), exact: true })
    .fill(text);
  await expect(form.getByRole('img', { name: mediaEn.media_brand_preview_alt({}) })).toBeVisible();
  await form.getByRole('button', { name: mediaEn.media_brand_submit({}) }).click();
  await expect(panel(page).getByRole('textbox', { name: mediaEn.media_alt_label({}) })).toHaveValue(
    `${text}.`,
  );
}

export const brandImages: Drive = {
  steps: [
    {
      name: 'Add a brand and open its style',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/settings/brands'));
        await page
          .getByRole('textbox', { name: settingsEn.settings_brand_new({}) })
          .fill(brand(ctx));
        await page.getByRole('button', { name: settingsEn.settings_brand_add({}) }).click();
        await page
          .getByRole('link', { name: settingsEn.settings_style_open_of({ name: brand(ctx) }) })
          .click();
        await expect(page.getByText(settingsEn.settings_style_preview_no_logo({}))).toBeVisible();
      },
    },
    {
      name: 'Upload a logo and see the example image',
      run: async (page) => {
        await page
          .getByLabel(settingsEn.settings_style_logo_on_light({}))
          .and(page.locator('input'))
          .setInputFiles(await logoFile(page));
        await expect(
          page.getByRole('img', { name: settingsEn.settings_style_preview_alt({}) }),
        ).toBeVisible();
      },
    },
    {
      name: 'Save the style',
      run: async (page) => {
        await page
          .getByRole('textbox', { name: settingsEn.settings_style_color_main({}), exact: true })
          .fill('#1F3D2B');
        const save = page.getByRole('button', { name: settingsEn.settings_style_save({}) });
        await save.click();
        await expect(page.getByText(settingsEn.settings_style_saved({}))).toBeVisible();
        await expect(save).toBeDisabled();
      },
    },
    {
      name: 'Make an image from it',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/media'));
        await page.getByRole('button', { name: mediaEn.media_brand_make({}) }).click();
        await dialog(page)
          .getByRole('combobox', { name: mediaEn.media_brand_brand({}) })
          .selectOption({ label: brand(ctx) });
        await makeImage(page, headline(ctx));
      },
    },
    {
      name: 'Make it again with a change',
      run: async (page, ctx) => {
        await panel(page)
          .getByRole('button', { name: mediaEn.media_brand_again({}) })
          .click();
        await expect(
          dialog(page).getByRole('textbox', {
            name: mediaEn.media_brand_text_headline({}),
            exact: true,
          }),
        ).toHaveValue(headline(ctx));
        await makeImage(page, changed(ctx));
      },
    },
    {
      name: 'Download it',
      run: async (page) => {
        const download = page.waitForEvent('download');
        await panel(page)
          .getByRole('button', { name: en.media_download({}) })
          .click();
        expect((await download).suggestedFilename()).toMatch(/\.jpg$/);
        await expect(panel(page)).toBeVisible();
      },
    },
    {
      name: 'Keep what is typed when the file cannot be fetched',
      run: async (page, ctx) => {
        const alt = panel(page).getByRole('textbox', { name: mediaEn.media_alt_label({}) });
        await alt.fill('Not saved yet');
        await page.context().route(DOWNLOAD, (route) => route.fulfill({ status: 503 }));
        const beside = page.context().waitForEvent('page');
        await panel(page)
          .getByRole('button', { name: en.media_download({}) })
          .click();
        await (await beside).close();
        await page.context().unroute(DOWNLOAD);
        await expect(alt).toHaveValue('Not saved yet');
        await alt.fill(`${changed(ctx)}.`);
      },
    },
    {
      name: 'Start a post with it',
      run: async (page, ctx) => {
        await panel(page)
          .getByRole('link', { name: mediaEn.media_create_post({}) })
          .click();
        await expect(page).toHaveURL(/\/compose\?image=media_/);
        await expect(
          page.getByRole('textbox', { name: composeEn.compose_alt_text_label({ position: 1 }) }),
        ).toHaveValue(`${changed(ctx)}.`);
        await expect(
          page.getByRole('textbox', { name: composeEn.compose_text_label({}), exact: true }),
        ).toBeVisible();
      },
    },
  ],
};
