import { randomBytes } from 'node:crypto';
import { test } from '@playwright/test';
import { fromEnv } from './env.ts';
import { drives } from './verify/drives/index.ts';

for (const [feature, drive] of Object.entries(drives)) {
  test(`the ${feature} drive passes`, async ({ page }) => {
    const ctx = { baseUrl: fromEnv('E2E_BASE_URL'), run: randomBytes(3).toString('hex') };
    let failed: unknown = null;
    try {
      for (const step of drive.steps) await test.step(step.name, () => step.run(page, ctx));
    } catch (err) {
      failed = err;
    }
    try {
      await drive.teardown?.(page, ctx);
    } catch (err) {
      throw failed === null ? err : new AggregateError([failed, err], 'step and teardown failed');
    }
    if (failed !== null) throw failed;
  });
}
