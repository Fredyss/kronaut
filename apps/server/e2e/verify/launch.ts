import { randomBytes } from 'node:crypto';
import * as en from '@kronaut/i18n/messages/en';
import { chromium, expect } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { OWNER, TIME_ZONE } from '../env.ts';
import { type Instance, startInstance } from '../instance.ts';
import { AUTH_FILE, clearState, readLiveState, writeState } from './state.ts';

async function signIn(instance: Instance): Promise<void> {
  const password = randomBytes(18).toString('base64url');
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ locale: 'en-US', timezoneId: TIME_ZONE });
    const page = await context.newPage();
    await page.goto(instance.setupLink);
    await page.getByLabel(en.reset_password({}), { exact: true }).fill(password);
    await page.getByLabel(en.reset_confirm({}), { exact: true }).fill(password);
    await page.getByRole('button', { name: en.reset_submit({}) }).click();
    await page.getByLabel(en.login_email({}), { exact: true }).fill(OWNER.email);
    await page.getByLabel(en.login_password({}), { exact: true }).fill(password);
    await page.getByRole('button', { name: en.login_submit({}) }).click();
    await expect(page.getByRole('navigation', { name: en.nav_label({}) })).toBeVisible();
    await context.storageState({ path: AUTH_FILE });
  } finally {
    await browser.close();
  }
}

function stopOnSignal(started: Promise<Instance>): void {
  let stopping = false;
  const stop = async (): Promise<void> => {
    if (stopping) return;
    stopping = true;
    clearState();
    await started.then(
      (instance) => instance.stop(),
      () => undefined,
    );
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

async function main(): Promise<void> {
  const existing = await readLiveState();
  if (existing.kind === 'running') {
    throw new Error(
      `an instance is already running at ${existing.state.baseUrl} (pid ${existing.state.pid}); run pnpm verify:cleanup first`,
    );
  }
  clearState();
  const started = startInstance();
  stopOnSignal(started);
  const instance = await started;
  try {
    await signIn(instance);
  } catch (err) {
    clearState();
    await instance.stop();
    throw err;
  }
  writeState({
    pid: process.pid,
    baseUrl: instance.baseUrl,
    startedAt: Temporal.Now.instant().toString(),
  });
  process.stdout.write(`ready ${instance.baseUrl}\n`);
}

await main();
