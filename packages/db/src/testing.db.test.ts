import { setTimeout } from 'node:timers/promises';
import pg from 'pg';
import { expect, it } from 'vitest';
import { startTestDatabase, withPool } from './testing.ts';

it('closes a pool only once the queries that nobody waits for are over', async () => {
  const test = await startTestDatabase();
  let over = false;
  await withPool(test.appUrl, async (pool) => {
    void pool.query('select pg_sleep(1)').then(() => {
      over = true;
    });
  });
  expect(over).toBe(true);
  await test.stop();
});

it('stops only once the connections that are closing are closed', async () => {
  const test = await startTestDatabase();
  const client = new pg.Client({ connectionString: test.appUrl });
  const errors: Error[] = [];
  client.on('error', (error) => errors.push(error));
  await client.connect();
  const stopped = test.stop();
  await setTimeout(1_000);
  await client.end();
  await stopped;
  expect(errors).toEqual([]);
});
