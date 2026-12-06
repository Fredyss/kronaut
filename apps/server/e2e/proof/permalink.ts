import { chromium } from '@playwright/test';
import { PERMALINK_CONTEXT } from './headers.ts';

const SETTLE_MS = 5_000;

export async function showsLoggedOut(
  urls: readonly string[],
  token: string,
): Promise<Map<string, boolean>> {
  const seen = new Map<string, boolean>();
  if (urls.length === 0) return seen;
  const browser = await chromium.launch({ headless: true });
  try {
    for (const url of urls) {
      const context = await browser.newContext(PERMALINK_CONTEXT);
      const page = await context.newPage();
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(SETTLE_MS);
        seen.set(url, (await page.locator('body').innerText()).includes(token));
      } catch {
        seen.set(url, false);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
  return seen;
}
