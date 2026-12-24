import * as composeEn from '@kronaut/i18n/compose/messages/en';
import * as settingsEn from '@kronaut/i18n/settings/messages/en';
import { expect, type Page } from '@playwright/test';
import { type Drive, type DriveContext, url } from './support.ts';

const groupName = (ctx: DriveContext) => `Verify group ${ctx.run}`;
const textName = (ctx: DriveContext) => `Verify text ${ctx.run}`;

async function api(page: Page, ctx: DriveContext, path: string): Promise<string> {
  const me = await page.request.get(url(ctx, '/v1/me'));
  const body = (await me.json()) as { workspaces: { id: string }[] };
  return url(ctx, `/v1/workspaces/${body.workspaces[0]?.id ?? ''}/${path}`);
}

function headers(ctx: DriveContext) {
  return { origin: new URL(ctx.baseUrl).origin, 'idempotency-key': crypto.randomUUID() };
}

async function idOf(page: Page, ctx: DriveContext, list: string, name?: string): Promise<string> {
  const response = await page.request.get(await api(page, ctx, list));
  const { items } = (await response.json()) as { items: { id: string; name?: string }[] };
  return items.find((item) => name === undefined || item.name === name)?.id ?? '';
}

async function openPreset(page: Page, ctx: DriveContext) {
  await page.goto(url(ctx, '/settings/groups'));
  const name = settingsEn.settings_group_preset_of({ name: groupName(ctx) });
  await page.getByRole('button', { name }).click();
  return page
    .getByRole('dialog', { name })
    .getByRole('combobox', { name: settingsEn.settings_group_preset_text({}) });
}

export const groupPreset: Drive = {
  steps: [
    {
      name: 'Open the preset of a group with one channel',
      run: async (page, ctx) => {
        const paragraph = { type: 'paragraph', content: [{ type: 'text', text: 'Good morning!' }] };
        const text = await page.request.post(await api(page, ctx, 'saved-texts'), {
          headers: headers(ctx),
          data: { name: textName(ctx), doc: { type: 'doc', content: [paragraph] } },
        });
        expect(text.status()).toBe(201);
        const group = await page.request.post(await api(page, ctx, 'groups'), {
          headers: headers(ctx),
          data: { name: groupName(ctx) },
        });
        expect(group.status()).toBe(201);
        const { id } = (await group.json()) as { id: string };
        const channelId = await idOf(page, ctx, 'channels');
        const member = await page.request.put(
          await api(page, ctx, `groups/${id}/channels/${channelId}`),
          { headers: headers(ctx) },
        );
        expect(member.status()).toBe(204);
        await expect(await openPreset(page, ctx)).toHaveValue('');
        await expect(
          page.getByText(settingsEn.settings_group_preset_no_settings({})),
        ).toBeVisible();
      },
    },
    {
      name: 'Pick the starter text and see it kept after a reload',
      run: async (page, ctx) => {
        const select = page.getByRole('combobox', {
          name: settingsEn.settings_group_preset_text({}),
        });
        await select.selectOption({ label: textName(ctx) });
        await expect(
          page.getByRole('dialog').getByText(settingsEn.settings_group_preset_saved({})),
        ).toBeVisible();
        const textId = await idOf(page, ctx, 'saved-texts', textName(ctx));
        await expect(await openPreset(page, ctx)).toHaveValue(textId);
      },
    },
    {
      name: 'Add the group to a new post and see the starter text filled in',
      run: async (page, ctx) => {
        await page.goto(url(ctx, '/compose'));
        const text = page.getByRole('textbox', { name: composeEn.compose_text_label({}) });
        await expect(text).toBeEmpty();
        await page
          .getByRole('button', { name: composeEn.compose_group_add_of({ name: groupName(ctx) }) })
          .click();
        await expect(text).toHaveText('Good morning!');
      },
    },
    {
      name: 'Write over it, add the group again and choose the starter text',
      run: async (page, ctx) => {
        const text = page.getByRole('textbox', { name: composeEn.compose_text_label({}) });
        await text.fill('My own words');
        await page.getByRole('checkbox', { checked: true }).first().click();
        await page
          .getByRole('button', { name: composeEn.compose_group_add_of({ name: groupName(ctx) }) })
          .click();
        await expect(
          page.getByText(composeEn.compose_starter_ask({ name: groupName(ctx) })),
        ).toBeVisible();
        await expect(text).toHaveText('My own words');
        await page.getByRole('button', { name: composeEn.compose_starter_replace({}) }).click();
        await expect(text).toHaveText('Good morning!');
        await expect(text).toBeFocused();
      },
    },
  ],
  teardown: async (page, ctx) => {
    for (const [list, name] of [
      ['groups', groupName(ctx)],
      ['saved-texts', textName(ctx)],
    ] as const) {
      const id = await idOf(page, ctx, list, name);
      if (id === '') continue;
      const deleted = await page.request.delete(await api(page, ctx, `${list}/${id}`), {
        headers: headers(ctx),
      });
      expect(deleted.status()).toBe(204);
    }
  },
};
