import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { accountA, db, stopPosts } from '../../../flow/posts/testing.ts';
import { FAKE_MOST } from '../testing/fake-model.ts';
import {
  ageRuns,
  answerOf,
  brief,
  forgetRuns,
  instance,
  propose,
  runs,
  spent,
  startAssistant,
} from '../testing/rig.ts';
import { purgeAssistantRuns } from './retention.ts';

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startAssistant(test);
});

beforeEach(forgetRuns);

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function purge() {
  const now = () => Temporal.Now.instant();
  return purgeAssistantRuns({ db, logger: pino({ level: 'silent' }), now });
}

it('empties an answer after 15 minutes, keeps the run for a day, and the sum for good', async () => {
  await answerOf(await propose(instance(), brief([accountA])));
  await purge();
  expect((await runs())[0]?.answer).not.toBeNull();
  await ageRuns(16);
  expect(JSON.parse(await purge())).toMatchObject({ answers: 1, runs: 0, failed: 0 });
  expect(await runs()).toMatchObject([{ state: 'done', answer: null }]);
  await ageRuns(24 * 60);
  expect(JSON.parse(await purge())).toMatchObject({ answers: 0, runs: 1, failed: 0 });
  expect(await runs()).toEqual([]);
  expect(await spent()).toBe(200_000);
});

it('keeps the full amount of a call whose server stopped, after its run is gone', async () => {
  let release = () => {};
  const server = instance();
  server.model.reply = () =>
    new Promise((resolve) => {
      release = () => resolve({ reason: 'busy', cost: 'unknown', cause: '' });
    });
  const lost = propose(server, brief([accountA]));
  await expect.poll(() => server.model.asked.length).toBe(1);
  await ageRuns(24 * 60 + 1);
  expect(JSON.parse(await purge())).toMatchObject({ runs: 1 });
  expect(await runs()).toEqual([]);
  expect(await spent()).toBe(FAKE_MOST);
  release();
  await lost;
});
