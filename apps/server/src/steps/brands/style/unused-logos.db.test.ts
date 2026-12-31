import { createHash } from 'node:crypto';
import { startTestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { type Kept, type LookSetup, startLook } from '../../../actors/media/check/testing.ts';
import { advisoryLock, whileHeld } from '../../../testing/lock-wait.ts';
import { removeUnusedLogos } from './unused-logos.ts';

let s: LookSetup;

beforeAll(async () => {
  s = await startLook(await startTestDatabase(), 'unused-logos');
});

afterAll(async () => {
  await s?.stop();
});

beforeEach(async () => {
  await s.query(sql`delete from brand_logos`);
});

async function oldLogo(): Promise<Kept> {
  const logo = await s.logo(s.fx.a);
  await s.query(sql`update brand_logos set created_at = now() - interval '25 hours'`);
  return logo;
}

it('keeps an old logo without a style while publishing is paused', async () => {
  const logo = await oldLogo();
  expect(JSON.parse(await s.paused(() => removeUnusedLogos(s.deps)))).toMatchObject({ logos: 0 });
  expect(await s.deps.store.has(logo.key)).toBe(true);
  expect(JSON.parse(await removeUnusedLogos(s.deps))).toMatchObject({ logos: 1 });
  expect(await s.deps.store.has(logo.key)).toBe(false);
});

it('keeps the file when another row names it by the time its key is free', async () => {
  const { key, bytes } = await oldLogo();
  const sha256 = createHash('sha256').update(bytes).digest();
  const removed = await whileHeld(
    s.owner,
    advisoryLock(`media_key:${key}`),
    () => removeUnusedLogos(s.deps),
    async () => {
      await s.query(sql`
        insert into brand_logos (workspace_id, brand_id, storage_key, sha256, bytes, width, height)
        select workspace_id, id, ${key}, ${sha256}, 64, 32, 18 from brands limit 1`);
    },
  );
  expect(JSON.parse(removed)).toMatchObject({ logos: 1, failed: 0 });
  expect(await s.deps.store.has(key)).toBe(true);
});
