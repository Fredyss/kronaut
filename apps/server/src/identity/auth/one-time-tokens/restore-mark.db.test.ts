import { randomUUID } from 'node:crypto';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PASSWORD } from '../../../base/http/testing.ts';
import { installJobQueue } from '../../../infrastructure/jobs/job-queue.ts';
import {
  mailedLink,
  newPerson,
  openLink,
  post,
  type SetupRig,
  setupRig,
  withFactor,
} from '../second-factor/testing/setup-rig.ts';
import { issueResetToken } from './reset-token.ts';
import { restoreMark } from './restore-mark.ts';

const NEW_PASSWORD = 'a brand new passphrase';

let test: TestDatabase;
let rig: SetupRig;

beforeAll(async () => {
  test = await startTestDatabase();
  rig = setupRig(test);
  await installJobQueue(test.ownerUrl, rig.root);
});

afterAll(async () => {
  await rig?.stop();
  await test?.stop();
});

async function loadNeverRestored(): Promise<void> {
  await rig.rows(sql`delete from instance_state`);
  await rig.rows(sql`insert into instance_state (instance_id) values (${randomUUID()})`);
}

async function restore(): Promise<void> {
  await loadNeverRestored();
  await rig.rows(sql`select instance_mark_restored()`);
}

beforeEach(loadNeverRestored);

async function resetLinkFor(id: string): Promise<string> {
  const [user] = await rig.rows(sql<{ hash: string }>`
    select password_hash as hash from users where id = ${id}`);
  const restored = await rig.db.withActor({ kind: 'user', id }, restoreMark);
  return issueResetToken(rig.instance.deps.keys.reset, {
    userId: id,
    passwordHash: user?.hash ?? null,
    restored,
    now: rig.now(),
  });
}

function reset(token: string): Promise<Response> {
  return post(rig, 'password', { token, password: NEW_PASSWORD });
}

async function opened(token: string): Promise<number> {
  return (await openLink(rig, token)).status;
}

describe('one-time links after a restore (AUTH-06)', () => {
  it('refuses a reset link from before it, though the old password is back', async () => {
    const who = await newPerson(rig, 'reset-before');
    const token = await resetLinkFor(who.id);
    await restore();
    expect((await reset(token)).status).toBe(400);
    expect((await reset(await resetLinkFor(who.id))).status).toBe(200);
  });

  it('refuses a setup link from before it, though its use is forgotten', async () => {
    const who = await newPerson(rig, 'setup-before');
    const token = await mailedLink(rig, who.cookie);
    expect(await opened(token)).toBe(204);
    await rig.rows(sql`
      delete from security_events where user_id = ${who.id} and kind = 'user.setup_link_opened'`);
    await restore();
    expect(await opened(token)).toBe(400);
  });

  it('refuses links from between two restores of the same backup', async () => {
    const who = await newPerson(rig, 'between');
    await restore();
    const token = await resetLinkFor(who.id);
    await restore();
    expect((await reset(token)).status).toBe(400);
  });

  it('refuses the second step of a sign-in begun before it', async () => {
    const who = await withFactor(rig, 'half-in');
    const login = await post(rig, 'login', {
      email: 'half-in@example.test',
      password: PASSWORD,
    });
    const { challenge } = (await login.json()) as { challenge: string };
    await restore();
    const typed = { challenge, method: 'recovery_code', code: who.codes[0] };
    expect((await post(rig, 'login/code', typed)).status).toBe(401);
  });

  it('keeps links alive through a pause and a release', async () => {
    const who = await newPerson(rig, 'released');
    const token = await resetLinkFor(who.id);
    await rig.rows(sql`select instance_pause()`);
    await rig.rows(sql`select instance_release(instance_id, null) from instance_state`);
    expect((await reset(token)).status).toBe(200);
  });
});
