import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import * as en from '@kronaut/i18n/messages/en';
import { chromium, expect } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { OWNER, TIME_ZONE } from '../env.ts';
import { type Instance, startInstance } from '../instance.ts';
import { claimLaunch, releaseLaunch } from './lock.ts';
import { shutdownOnce } from './shutdown.ts';
import { AUTH_FILE, clearState, writeState } from './state.ts';
import { advice, readStatus } from './status.ts';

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

function buildWeb(): void {
  const build = spawnSync('pnpm', ['--filter', '@kronaut/web', 'build'], { stdio: 'inherit' });
  if (build.status !== 0) throw new Error('the web build failed');
}

async function claim(): Promise<void> {
  const status = await readStatus();
  if (status.kind === 'running' || status.kind === 'starting' || status.kind === 'unanswered') {
    throw new Error(advice(status));
  }
  const got = claimLaunch(process.pid, Temporal.Now.instant().epochMilliseconds);
  if (!got.claimed) {
    throw new Error(`${got.by} holds .verify/launch.lock and is starting; wait for its ready line`);
  }
  clearState();
}

function stopOnSignal(shutdown: () => Promise<void>): void {
  let signalled = false;
  const onSignal = async (): Promise<void> => {
    if (signalled) process.exit(130);
    signalled = true;
    await shutdown().catch((err: unknown) => process.stderr.write(`stop failed: ${String(err)}\n`));
    process.exit(0);
  };
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);
}

async function main(): Promise<void> {
  await claim();
  const release = () => {
    clearState();
    releaseLaunch(process.pid);
  };
  let started: Promise<Instance>;
  try {
    buildWeb();
    started = startInstance();
  } catch (err) {
    release();
    throw err;
  }
  const shutdown = shutdownOnce(started, release);
  stopOnSignal(shutdown);
  let instance: Instance;
  try {
    instance = await started;
    await signIn(instance);
  } catch (err) {
    await shutdown().catch(() => undefined);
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
