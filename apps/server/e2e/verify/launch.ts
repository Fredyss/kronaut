import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import * as accountEn from '@kronaut/i18n/account/messages/en';
import * as en from '@kronaut/i18n/messages/en';
import { chromium, expect, type Page } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { OWNER, TIME_ZONE } from '../env.ts';
import { type Instance, startInstance } from '../instance.ts';
import { claimLaunch, releaseLaunch } from './lock.ts';
import { shutdownOnce, signalHandler } from './shutdown.ts';
import { authFile, forgetState, releaseState, writeState } from './state.ts';
import { advice, readStatus } from './status.ts';

// The session of the first password may set up a second factor for 15 minutes. The drives get an everyday one instead.
async function signInAgain(page: Page, password: string): Promise<void> {
  await page.getByRole('button', { name: OWNER.name, exact: true }).click();
  await page.getByRole('button', { name: en.account_logout({}), exact: true }).click();
  await page.getByLabel(en.login_email({}), { exact: true }).fill(OWNER.email);
  await page.getByLabel(en.login_password({}), { exact: true }).fill(password);
  await page.getByRole('button', { name: en.login_submit({}), exact: true }).click();
}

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
    await page.getByRole('button', { name: accountEn.factor_later({}) }).click();
    await signInAgain(page, password);
    await expect(page.getByRole('navigation', { name: en.nav_label({}) })).toBeVisible();
    await context.storageState({ path: authFile(process.pid) });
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
    throw new Error(`${got.by} holds the launch lock and is starting; wait for its ready line`);
  }
  forgetState();
}

function stopOnSignal(shutdown: () => Promise<void>): void {
  const onSignal = signalHandler(
    shutdown,
    (code) => process.exit(code),
    (err) => process.stderr.write(`stop failed: ${String(err)}\n`),
  );
  process.on('SIGINT', () => void onSignal());
  process.on('SIGTERM', () => void onSignal());
}

async function main(): Promise<void> {
  await claim();
  const release = () => {
    releaseState(process.pid);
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
