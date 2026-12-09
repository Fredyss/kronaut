import { randomBytes } from 'node:crypto';
import * as en from '@kronaut/i18n/messages/en';
import { chromium, expect } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { OWNER, TIME_ZONE } from '../env.ts';
import { type Instance, startInstance } from '../instance.ts';
import { claimLaunch, releaseLaunch } from './lock.ts';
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
    releaseLaunch(process.pid);
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

async function claim(): Promise<void> {
  const existing = await readLiveState();
  if (existing.kind === 'running') {
    throw new Error(
      `an instance is already running at ${existing.state.baseUrl} (pid ${existing.state.pid}); run pnpm verify:cleanup first`,
    );
  }
  const held = claimLaunch(process.pid, Temporal.Now.instant().epochMilliseconds);
  if (held !== null) {
    throw new Error(
      `another launch (pid ${held.pid}) is starting; wait for its ready line, or stop it with Ctrl-C`,
    );
  }
  clearState();
}

async function main(): Promise<void> {
  await claim();
  const started = startInstance();
  stopOnSignal(started);
  let instance: Instance;
  try {
    instance = await started;
    await signIn(instance);
  } catch (err) {
    clearState();
    await started.then(
      (running) => running.stop(),
      () => undefined,
    );
    releaseLaunch(process.pid);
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
