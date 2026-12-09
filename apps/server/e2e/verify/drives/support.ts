import * as composeEn from '@kronaut/i18n/compose/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { expect, type Page } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { CHANNEL, TIME_ZONE } from '../../env.ts';

export interface DriveContext {
  readonly baseUrl: string;
  readonly run: string;
}

export interface Step {
  readonly name: string;
  readonly run: (page: Page, ctx: DriveContext) => Promise<void>;
}

export interface Drive {
  readonly steps: readonly Step[];
  readonly teardown?: (page: Page, ctx: DriveContext) => Promise<void>;
}

export function url(ctx: DriveContext, path: string): string {
  return new URL(path, ctx.baseUrl).href;
}

export function weekAhead(): string {
  return Temporal.Now.plainDateISO(TIME_ZONE).add({ days: 7 }).toString();
}

export async function fillScheduledPost(
  page: Page,
  ctx: DriveContext,
  text: string,
): Promise<void> {
  await page.goto(url(ctx, '/compose'));
  await page.getByRole('textbox', { name: composeEn.compose_text_label({}) }).fill(text);
  await page.getByRole('checkbox', { name: CHANNEL.displayName }).check();
  await page.getByRole('radio', { name: en.compose_schedule({}) }).check();
  await page.getByLabel(en.compose_date({}), { exact: true }).fill(weekAhead());
  await page.getByLabel(en.compose_time({}), { exact: true }).fill('10:30');
}

export async function scheduledInCalendar(
  page: Page,
  ctx: DriveContext,
  text: string,
): Promise<void> {
  await page.goto(url(ctx, `/?view=list&date=${weekAhead()}`));
  await expect(page.getByRole('link', { name: text })).toContainText(
    en.destination_state_scheduled({}),
  );
}
