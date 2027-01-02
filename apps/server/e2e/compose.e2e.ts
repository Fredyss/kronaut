import * as calendarEn from '@kronaut/i18n/calendar/messages/en';
import * as channelsEn from '@kronaut/i18n/channels/messages/en';
import * as composeEn from '@kronaut/i18n/compose/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import * as postEn from '@kronaut/i18n/post/messages/en';
import * as settingsEn from '@kronaut/i18n/settings/messages/en';
import { expect, test } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { appUrl, CHANNEL, TIME_ZONE } from './env.ts';

const TEXT = 'Ahoj svet, čaká nás ťažký deň';
const ADDED = ', zajtra bude ľahšie';
const DRAFT = 'Koncept na neskôr';
const TAGGED = 'Príspevok so štítkom';
const TAG = 'Kampaň';
const SAVED_NAME = 'Podpis';
const SAVED_TEXT = ' S pozdravom, tím';
const SECOND = { id: '01900000-0000-7000-8000-000000000002', name: 'Second Bluesky' };
const SIGNED_NAME = 'Pätička';
const SIGNED_TEXT = 'Váš tím Kronaut';
// A string because this project has no DOM lib; it runs in the page.
const PASTE_STRAY = `(() => {
  const clipboardData = new DataTransfer();
  clipboardData.setData('text/plain', 'Stray');
  document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData, cancelable: true }));
})()`;

test('schedules a post a week ahead and keeps it after a reload', async ({ page }) => {
  const date = Temporal.Now.plainDateISO(TIME_ZONE).add({ days: 7 }).toString();
  await page.goto(appUrl('/compose'));
  await expect(
    page.getByRole('heading', { name: composeEn.compose_title({}), level: 1 }),
  ).toBeVisible();

  await page.getByRole('textbox', { name: composeEn.compose_text_label({}) }).fill(TEXT);
  await page.getByRole('checkbox', { name: CHANNEL.displayName }).check();
  await page.getByRole('radio', { name: en.compose_schedule({}) }).check();
  await page.getByLabel(en.compose_date({}), { exact: true }).fill(date);
  await page.getByLabel(en.compose_time({}), { exact: true }).fill('10:30');
  await page.getByRole('button', { name: en.compose_schedule({}) }).click();
  await expect(page).toHaveURL(/\/posts\/[^/]+$/);

  await page.goto(appUrl(`/?view=list&date=${date}`));
  const chip = page.getByRole('link', { name: TEXT });
  await expect(chip).toContainText(en.destination_state_scheduled({}));
  await expect(chip).toContainText(en.provider_bluesky({}));
  await page.reload();
  await expect(chip).toContainText(en.destination_state_scheduled({}));
  const firstOptions = page.getByRole('button', {
    name: calendarEn.calendar_entry_options({ text: TEXT }),
  });
  await firstOptions.scrollIntoViewIfNeeded();
  await firstOptions.click();
  await page.getByRole('menuitem', { name: en.post_action_edit({}) }).click();
  const dialog = page.getByRole('dialog', { name: en.post_edit_title({}) });
  const editor = dialog.getByRole('textbox', { name: composeEn.compose_text_label({}) });
  await expect(editor).toHaveText(TEXT);
  await editor.click();
  await editor.pressSequentially(ADDED);
  await dialog.getByRole('button', { name: en.compose_schedule({}) }).click();
  await expect(dialog).toHaveCount(0);
  const edited = page.getByRole('link', { name: `${TEXT}${ADDED}` });
  await expect(edited).toContainText(en.destination_state_scheduled({}));

  const options = page.getByRole('button', {
    name: calendarEn.calendar_entry_options({ text: `${TEXT}${ADDED}` }),
  });
  await options.scrollIntoViewIfNeeded();
  const box = await options.boundingBox();
  // Too low for the menu to fit below, on any weekday.
  await page.setViewportSize({ width: 1280, height: Math.ceil((box?.y ?? 0) + 54) });
  await options.click();
  await page.getByRole('menuitem', { name: en.post_action_delete({}) }).click();
  await page.getByRole('button', { name: en.post_delete_confirm({}) }).click();
  await expect(edited).toHaveCount(0);
});

test('goes back to the calendar with the arrow on the page', async ({ page }) => {
  await page.goto(appUrl('/compose'));
  await page.getByRole('link', { name: composeEn.compose_back({}) }).click();
  await expect(
    page.getByRole('link', { name: calendarEn.calendar_create_post({}), exact: true }),
  ).toBeVisible();
  await expect(page).not.toHaveURL(/compose/);
});

test('switches the preview to another channel on the page', async ({ page }) => {
  await page.route('**/v1/workspaces/*/channels', async (route) => {
    const response = await route.fetch();
    const { items, ...rest } = await response.json();
    const second = { ...items[0], id: SECOND.id, displayName: SECOND.name };
    await route.fulfill({ response, json: { ...rest, items: [...items, second] } });
  });
  await page.goto(appUrl('/compose'));
  await page.getByRole('checkbox', { name: CHANNEL.displayName }).check();
  await page.getByRole('checkbox', { name: SECOND.name }).check();
  const preview = page.getByRole('group', { name: composeEn.compose_preview_channel({}) });
  const other = preview.getByRole('button', { name: SECOND.name });
  await other.click();
  await expect(other).toHaveAttribute('aria-pressed', 'true');
});

test('keeps a draft, then edits it from the calendar draft list', async ({ page }) => {
  await page.goto(appUrl('/compose'));
  await page.getByRole('textbox', { name: composeEn.compose_text_label({}) }).fill(DRAFT);
  await page.getByRole('checkbox', { name: CHANNEL.displayName }).check();
  await page.getByRole('radio', { name: composeEn.compose_keep_draft({}) }).check();
  await page.getByRole('button', { name: en.compose_save_draft({}) }).click();
  await expect(page).toHaveURL(/\/posts\/[^/]+$/);

  await page.getByRole('link', { name: en.post_action_edit({}) }).click();
  const overPost = page.getByRole('dialog', { name: en.post_edit_title({}) });
  await expect(overPost).toBeVisible();
  await overPost.getByRole('button', { name: en.close({}) }).click();
  await expect(overPost).toHaveCount(0);
  await expect(page).toHaveURL(/\/posts\/[^/?]+$/);

  await page.goto(appUrl('/?view=list'));
  await page.getByRole('link', { name: DRAFT }).click();
  const dialog = page.getByRole('dialog', { name: en.post_edit_title({}) });
  const editor = dialog.getByRole('textbox', { name: composeEn.compose_text_label({}) });
  await expect(editor).toHaveText(DRAFT);
  await expect(dialog.getByRole('radio', { name: composeEn.compose_keep_draft({}) })).toBeChecked();
  await editor.click();
  await editor.pressSequentially(ADDED);
  await dialog.getByRole('button', { name: en.compose_save_draft({}) }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('link', { name: `${DRAFT}${ADDED}` })).toBeVisible();
});

test('tags a post in the composer and shows it on the calendar', async ({ page }) => {
  const date = Temporal.Now.plainDateISO(TIME_ZONE).add({ days: 9 }).toString();
  await page.goto(appUrl('/compose'));
  await page.getByRole('textbox', { name: composeEn.compose_text_label({}) }).fill(TAGGED);
  await page.getByRole('checkbox', { name: CHANNEL.displayName }).check();
  await page.getByRole('combobox', { name: en.tags_add({}) }).fill(TAG);
  await page.getByRole('option', { name: en.tags_create({ name: TAG }) }).click();
  await expect(page.getByRole('button', { name: en.tags_remove({ name: TAG }) })).toBeVisible();
  await page.getByRole('radio', { name: en.compose_schedule({}) }).check();
  await page.getByLabel(en.compose_date({}), { exact: true }).fill(date);
  await page.getByLabel(en.compose_time({}), { exact: true }).fill('12:00');
  await page.getByRole('button', { name: en.compose_schedule({}) }).click();
  await expect(page).toHaveURL(/\/posts\/[^/]+$/);

  await page.goto(appUrl(`/?view=list&date=${date}`));
  await expect(page.getByRole('link', { name: `Tags: ${TAG}` })).toBeVisible();
});

test('saves a text in settings and inserts it in the composer', async ({ page }) => {
  await page.goto(appUrl('/settings/saved-texts'));
  const main = page.getByRole('main');
  await main.getByRole('button', { name: settingsEn.settings_saved_text_add({}) }).click();
  await main.getByLabel(settingsEn.settings_saved_text_name({}), { exact: true }).fill(SAVED_NAME);
  await main.getByLabel(settingsEn.settings_saved_text_text({}), { exact: true }).fill(SAVED_TEXT);
  await main.getByRole('button', { name: en.settings_save({}) }).click();
  await expect(main.getByText(SAVED_TEXT)).toBeVisible();

  await page.goto(appUrl('/compose'));
  const editor = page.getByRole('textbox', { name: composeEn.compose_text_label({}) });
  await editor.fill(TEXT);
  const menu = page.getByRole('combobox', { name: composeEn.compose_insert_saved_text({}) });
  await menu.selectOption({ label: SAVED_NAME });
  await expect(editor).toHaveText(TEXT);
  await page.getByRole('button', { name: composeEn.compose_insert({}), exact: true }).click();
  await expect(editor).toHaveText(`${TEXT}${SAVED_TEXT}`);
  await expect(menu).toHaveValue('');
  await expect(editor).toBeFocused();

  await editor.press('ControlOrMeta+z');
  await expect(editor).toHaveText(TEXT);
});

test('adds a channel signature to the preview and the scheduled post', async ({ page }) => {
  const date = Temporal.Now.plainDateISO(TIME_ZONE).add({ days: 10 }).toString();
  await page.goto(appUrl('/settings/saved-texts'));
  const main = page.getByRole('main');
  await main.getByRole('button', { name: settingsEn.settings_saved_text_add({}) }).click();
  await main.getByLabel(settingsEn.settings_saved_text_name({}), { exact: true }).fill(SIGNED_NAME);
  await main.getByLabel(settingsEn.settings_saved_text_text({}), { exact: true }).fill(SIGNED_TEXT);
  await main.getByRole('button', { name: en.settings_save({}), exact: true }).click();
  await expect(main.getByText(SIGNED_TEXT)).toBeVisible();

  await page.goto(appUrl('/channels'));
  const signature = page.getByRole('combobox', { name: channelsEn.channels_signature({}) });
  await signature.selectOption({ label: SIGNED_NAME });
  await expect(signature).not.toHaveValue('');

  await page.goto(appUrl('/compose'));
  await page.getByRole('textbox', { name: composeEn.compose_text_label({}) }).fill(TEXT);
  await page.getByRole('checkbox', { name: CHANNEL.displayName }).check();
  await expect(page.getByText(SIGNED_TEXT)).toBeVisible();
  await page.getByRole('radio', { name: en.compose_schedule({}) }).check();
  await page.getByLabel(en.compose_date({}), { exact: true }).fill(date);
  await page.getByLabel(en.compose_time({}), { exact: true }).fill('14:00');
  await page.getByRole('button', { name: en.compose_schedule({}) }).click();
  await expect(page).toHaveURL(/\/posts\/[^/]+$/);
  await expect(page.getByRole('article')).toContainText(SIGNED_TEXT);
  await expect(page.getByText(postEn.post_signature({ text: SIGNED_TEXT }))).toBeVisible();

  await page.goto(appUrl('/channels'));
  await signature.selectOption({ label: channelsEn.channels_signature_none({}) });
  await expect(signature).toHaveValue('');
});

test('opens the composer over the calendar and closes back to it', async ({ page }) => {
  await page.goto(appUrl('/?view=list'));
  await page.getByRole('link', { name: calendarEn.calendar_create_post({}), exact: true }).click();
  const dialog = page.getByRole('dialog', { name: en.post_new_title({}) });
  const editor = dialog.getByRole('textbox', { name: composeEn.compose_text_label({}) });
  // A click reaches the leave guard before the next step; typed text arrives a tick after the key.
  await dialog.getByRole('checkbox', { name: CHANNEL.displayName }).check();
  await editor.click();
  await editor.pressSequentially('x');
  await editor.press('Escape');
  await dialog.getByRole('button', { name: en.post_discard_keep({}) }).click();
  await expect(editor).toBeFocused();
  await dialog.getByRole('button', { name: en.close({}) }).click();
  await dialog.getByRole('button', { name: en.post_discard_confirm({}) }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/\/\?view=list$/);
});

test('undoes a stray paste from the keyboard and still guards the text', async ({ page }) => {
  await page.goto(appUrl('/?view=list'));
  await page.getByRole('link', { name: calendarEn.calendar_create_post({}), exact: true }).click();
  const dialog = page.getByRole('dialog', { name: en.post_new_title({}) });
  const editor = dialog.getByRole('textbox', { name: composeEn.compose_text_label({}) });
  await editor.click();
  await editor.pressSequentially('Keep');
  await expect(editor).toHaveText('Keep');
  await page.evaluate(PASTE_STRAY);
  await expect(editor).toHaveText('KeepStray');

  await editor.press('ControlOrMeta+z');
  await expect(editor).toHaveText('Keep');
  await editor.press('Escape');
  await dialog.getByRole('button', { name: en.post_discard_keep({}) }).click();
  await expect(editor).toBeFocused();

  await editor.press('ControlOrMeta+Shift+z');
  await expect(editor).toHaveText('KeepStray');
});

test('counts the text against Bluesky and blocks a post over its limit', async ({ page }) => {
  await page.goto(appUrl('/compose'));
  await page.getByRole('checkbox', { name: CHANNEL.displayName }).check();
  await page.getByRole('textbox', { name: composeEn.compose_text_label({}) }).fill('x'.repeat(301));
  const network = en.provider_bluesky({});
  await expect(page.getByText(`${network} 301/300`, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: en.compose_publish_now({}) })).toBeDisabled();
});

test('schedules a long default after customizing Bluesky with short text', async ({ page }) => {
  const date = Temporal.Now.plainDateISO(TIME_ZONE).add({ days: 8 }).toString();
  await page.goto(appUrl('/compose'));
  const text = page.getByRole('textbox', { name: composeEn.compose_text_label({}) });
  await text.fill('x'.repeat(301));
  await page.getByRole('checkbox', { name: CHANNEL.displayName }).check();
  await page.getByRole('radio', { name: en.compose_schedule({}) }).check();
  await page.getByLabel(en.compose_date({}), { exact: true }).fill(date);
  await page.getByLabel(en.compose_time({}), { exact: true }).fill('11:00');
  const submit = page.getByRole('button', { name: en.compose_schedule({}) });
  await expect(submit).toBeDisabled();

  await page.getByRole('tab', { name: CHANNEL.displayName }).click();
  const channel = CHANNEL.displayName;
  await page.getByRole('button', { name: composeEn.compose_customize({ channel }) }).click();
  await text.fill('Short and sweet');
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page).toHaveURL(/\/posts\/[^/]+$/);
});

test('keeps the publish time readable beside the TikTok note on a tablet', async ({ page }) => {
  await page.route('**/v1/workspaces/*/channels', async (route) => {
    const response = await route.fetch();
    const { items } = (await response.json()) as { items: readonly object[] };
    const tiktok = { ...items[0], id: 'tiktok', provider: 'tiktok', needsConsent: true };
    await route.fulfill({ response, json: { items: [{ ...tiktok, displayName: 'Bakery' }] } });
  });
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto(appUrl('/compose'));
  await page.getByRole('checkbox', { name: 'Bakery' }).check();
  await page.getByRole('radio', { name: en.compose_schedule({}) }).check();
  await expect(page.getByText(composeEn.compose_consent_first({}))).toBeInViewport({ ratio: 1 });
  for (const label of [en.compose_date({}), en.compose_time({})])
    await expect(page.getByLabel(label, { exact: true })).toBeInViewport({ ratio: 1 });
});

test('keeps both buttons at the right edge when a post needs approval', async ({ page }) => {
  const date = Temporal.Now.plainDateISO(TIME_ZONE).add({ days: 9 }).toString();
  const error = { code: 'approval_required', message: 'Needs approval' };
  await page.route('**/schedule', (route) => route.fulfill({ status: 403, json: { error } }));
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto(appUrl('/compose'));
  await page.getByRole('textbox', { name: composeEn.compose_text_label({}) }).fill('Ask first');
  await page.getByRole('checkbox', { name: CHANNEL.displayName }).check();
  await page.getByRole('radio', { name: en.compose_schedule({}) }).check();
  await page.getByLabel(en.compose_date({}), { exact: true }).fill(date);
  await page.getByLabel(en.compose_time({}), { exact: true }).fill('11:00');
  const submit = page.getByRole('button', { name: en.compose_schedule({}) });
  await submit.click();
  const ask = page.getByRole('button', { name: en.compose_request_approval({}) });
  await expect(ask).toBeVisible();
  const [above, below] = [await ask.boundingBox(), await submit.boundingBox()];
  const rightOf = (box: typeof above) => Math.round((box?.x ?? 0) + (box?.width ?? 0));
  expect(below?.y).toBeGreaterThan(above?.y ?? 0);
  expect(rightOf(below)).toBe(rightOf(above));
});
