import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { type Browser, chromium, devices } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { TIME_ZONE } from '../env.ts';
import { drives } from './drives/index.ts';
import type { Drive } from './drives/support.ts';
import { type DriveResult, runFolder, screenshotName } from './evidence.ts';
import { parseDriveArgs, runDrive } from './run.ts';
import { authFile, EVIDENCE_DIR, type State, VERIFY_DIR } from './state.ts';
import { advice, readStatus } from './status.ts';

const REPO = dirname(VERIFY_DIR);

function usage(message: string): never {
  process.stderr.write(`${message}\nfeatures: ${Object.keys(drives).join(', ')}\n`);
  process.exit(2);
}

async function drive(
  browser: Browser,
  feature: string,
  steps: Drive,
  instance: State,
): Promise<DriveResult> {
  const { baseUrl } = instance;
  const folder = join(EVIDENCE_DIR, runFolder(feature, Temporal.Now.instant().toString()));
  mkdirSync(folder, { recursive: true });
  const context = await browser.newContext({
    ...devices['Desktop Chrome'],
    baseURL: baseUrl,
    storageState: authFile(instance.pid),
    locale: 'en-US',
    timezoneId: TIME_ZONE,
  });
  await context.tracing.start({ screenshots: true, snapshots: true });
  const page = await context.newPage();
  const ctx = { baseUrl, run: randomBytes(3).toString('hex') };
  const outcome = await runDrive(steps, page, ctx, async (index, name) => {
    const path = join(folder, screenshotName(index, name));
    // A full-page shot resizes the viewport, which closes open menus and popups.
    await page.screenshot({ path });
    return relative(REPO, path);
  });
  const trace = join(folder, 'trace.zip');
  await context.tracing.stop({ path: trace });
  await context.close();
  const result: DriveResult = {
    feature,
    ok: outcome.failure === null && outcome.teardownError === null,
    steps: outcome.steps,
    failedStep: outcome.failure?.step ?? null,
    error: outcome.failure?.error ?? null,
    teardownError: outcome.teardownError,
    trace: relative(REPO, trace),
  };
  writeFileSync(join(folder, 'result.json'), `${JSON.stringify(result, null, 2)}\n`);
  return result;
}

function report(result: DriveResult): void {
  for (const step of result.steps) {
    process.stdout.write(`step ${step.name}: ${step.screenshot ?? 'no screenshot'}\n`);
  }
  if (result.failedStep !== null) {
    process.stdout.write(`FAIL ${result.feature} at "${result.failedStep}": ${result.error}\n`);
  }
  if (result.teardownError !== null) {
    process.stdout.write(
      `FAIL ${result.feature} teardown: ${result.teardownError}; run pnpm verify:cleanup, then pnpm verify:launch\n`,
    );
  }
  if (result.ok) process.stdout.write(`ok ${result.feature}\n`);
  process.stdout.write(
    `trace ${result.trace} (open with: pnpm --filter @kronaut/server exec playwright show-trace <path>)\n`,
  );
}

async function main(): Promise<boolean> {
  const args = parseDriveArgs(process.argv.slice(2), drives);
  if (args.feature === null) usage('usage: pnpm verify:drive <feature> [--headed]');
  const steps = args.known ? drives[args.feature] : undefined;
  if (steps === undefined) usage(`unknown feature: ${args.feature}`);
  const read = await readStatus();
  if (read.kind !== 'running') usage(advice(read));
  const browser = await chromium.launch({ headless: !args.headed });
  try {
    const result = await drive(browser, args.feature, steps, read.state);
    report(result);
    return result.ok;
  } finally {
    await browser.close();
  }
}

process.exit((await main()) ? 0 : 1);
