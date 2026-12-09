import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { type Browser, chromium, devices } from '@playwright/test';
import { Temporal } from 'temporal-polyfill';
import { TIME_ZONE } from '../env.ts';
import { drives } from './drives/index.ts';
import { type DriveResult, runFolder, type StepRecord, screenshotName } from './evidence.ts';
import { AUTH_FILE, EVIDENCE_DIR, readState, VERIFY_DIR } from './state.ts';

const REPO = dirname(VERIFY_DIR);

function usage(message: string): never {
  process.stderr.write(`${message}\nfeatures: ${Object.keys(drives).join(', ')}\n`);
  process.exit(2);
}

async function drive(browser: Browser, feature: string, baseUrl: string): Promise<DriveResult> {
  const steps = drives[feature] ?? usage(`unknown feature: ${feature}`);
  const folder = join(EVIDENCE_DIR, runFolder(feature, Temporal.Now.instant().toString()));
  mkdirSync(folder, { recursive: true });
  const context = await browser.newContext({
    ...devices['Desktop Chrome'],
    baseURL: baseUrl,
    storageState: AUTH_FILE,
    locale: 'en-US',
    timezoneId: TIME_ZONE,
  });
  await context.tracing.start({ screenshots: true, snapshots: true });
  const page = await context.newPage();
  const ctx = { baseUrl, run: randomBytes(3).toString('hex') };
  const records: StepRecord[] = [];
  let failure: { step: string; error: string } | null = null;
  for (const [index, step] of steps.entries()) {
    try {
      await step.run(page, ctx);
    } catch (err) {
      failure = { step: step.name, error: (err as Error).message };
    }
    const screenshot = join(folder, screenshotName(index, step.name));
    // A full-page shot resizes the viewport, which closes open menus and popups.
    await page.screenshot({ path: screenshot });
    records.push({ name: step.name, screenshot: relative(REPO, screenshot) });
    if (failure !== null) break;
  }
  const trace = join(folder, 'trace.zip');
  await context.tracing.stop({ path: trace });
  await context.close();
  const result: DriveResult = {
    feature,
    ok: failure === null,
    steps: records,
    failedStep: failure?.step ?? null,
    error: failure?.error ?? null,
    trace: relative(REPO, trace),
  };
  writeFileSync(join(folder, 'result.json'), `${JSON.stringify(result, null, 2)}\n`);
  return result;
}

async function main(): Promise<boolean> {
  const feature = process.argv[2] ?? usage('usage: pnpm verify:drive <feature> [--headed]');
  const read = readState();
  if (read.kind !== 'running') usage('no running instance; run pnpm verify:launch first');
  const browser = await chromium.launch({ headless: !process.argv.includes('--headed') });
  try {
    const result = await drive(browser, feature, read.state.baseUrl);
    for (const step of result.steps)
      process.stdout.write(`step ${step.name}: ${step.screenshot}\n`);
    process.stdout.write(
      result.ok
        ? `ok ${feature}\n`
        : `FAIL ${feature} at "${result.failedStep}": ${result.error}\n`,
    );
    process.stdout.write(
      `trace ${result.trace} (open with: pnpm --filter @kronaut/server exec playwright show-trace <path>)\n`,
    );
    return result.ok;
  } finally {
    await browser.close();
  }
}

process.exit((await main()) ? 0 : 1);
