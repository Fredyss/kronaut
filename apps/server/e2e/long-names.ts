import { expect, type Locator, type Page } from '@playwright/test';

interface Sized {
  readonly scrollWidth: number;
  readonly clientWidth: number;
  readonly scrollHeight: number;
  readonly clientHeight: number;
}

export const NAME = 'BakeryAndCoffeeRoasters'.repeat(5);

export async function fill(page: Page, url: string, fields: RegExp, text: string): Promise<void> {
  await page.route(url, async (route) => {
    const response = await route.fetch();
    const json: unknown = JSON.parse(await response.text(), (key, value: unknown) =>
      fields.test(key) && typeof value === 'string' ? text : value,
    );
    await route.fulfill({ response, json });
  });
}

export async function expectFits(dialog: Locator): Promise<void> {
  await expect(dialog).toBeVisible();
  for (const part of [dialog, dialog.page().locator('html')]) {
    const hidden = await part.evaluate((node: Sized) => node.scrollWidth - node.clientWidth);
    expect(hidden).toBe(0);
  }
}

export async function expectInside(part: Locator): Promise<void> {
  await expect(part).toBeVisible();
  const box = await part.boundingBox();
  expect(box?.x).toBeGreaterThanOrEqual(0);
  const width = part.page().viewportSize()?.width ?? 0;
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
}

// The browser can draw a line a few pixels past its box when it breaks inside "ffee".
const DRAWN_PAST = 10;

export async function expectReadable(part: Locator): Promise<void> {
  await expectInside(part);
  const hidden = await part.evaluate((node: Sized) =>
    Math.max(node.scrollWidth - node.clientWidth, node.scrollHeight - node.clientHeight),
  );
  expect(hidden).toBeLessThan(DRAWN_PAST);
}

export async function routeChannels(page: Page, changes: readonly object[]): Promise<void> {
  await page.route('**/v1/workspaces/*/channels', async (route) => {
    const response = await route.fetch();
    const { items } = (await response.json()) as { items: readonly object[] };
    const long = { ...items[0], displayName: NAME, brandId: 'long', groupIds: ['long'] };
    const json = {
      items: changes.map((change, index) => ({ ...long, id: `ch${index}`, ...change })),
    };
    await route.fulfill({ response, json });
  });
}
