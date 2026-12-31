import type { ProviderError } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { restartPublishProgress } from '../../flow/posts/draft/progress.ts';
import { openSends } from '../../records/sends/open.ts';
import { reapLeases } from '../../steps/publish/sweeps.ts';
import {
  allowParts,
  approveByPerson,
  partStates,
  reply,
} from '../../steps/publish/testing/delayed.ts';
import { type FakeBehaviour, fakeVerifyDefaults } from '../../steps/publish/testing/fake.ts';
import {
  createApp,
  deps,
  fake,
  owner,
  publish,
  SYSTEM,
  seed,
  startHarness,
  stopHarness,
  updateDestination,
  workspaceId,
} from '../../steps/publish/testing/harness.ts';
import { type Seeded, sendsOf } from '../../steps/publish/testing.ts';
import { runVerify } from '../../steps/publish/verify/verify.ts';
import { publicSteps, record, setAccount, setApp } from './testing.ts';

const UPLOADED = { upload: 'first-session' };
const LIVE = { kind: 'publish', remoteId: 'r-2' } as const;
const UNPROVEN: ProviderError = { kind: 'transient', detail: 'try_later', unproven: true };

const refusal = (error: ProviderError) =>
  ({ kind: 'fail', at: 'after_public', error, checkpoint: UPLOADED }) as FakeBehaviour;

let test: TestDatabase;
let seeded: Seeded;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-publish-unproven');
  fake.configure({ mode: 'status_by_ref', windowMs: 3_600_000, poll: false });
});

afterAll(async () => {
  fake.configure(fakeVerifyDefaults);
  await stopHarness();
  await test?.stop();
});

function destination() {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .select(['state', 'state_reason', 'last_error_code', 'last_error_message'])
      .where('id', '=', seeded.destinationId)
      .executeTakeFirstOrThrow(),
  );
}

async function tryNow(): Promise<void> {
  await updateDestination(seeded, sql`run_at = now() - interval '1 second'`);
  await publish(seeded);
}

async function again(behaviour: FakeBehaviour): Promise<void> {
  fake.script(behaviour);
  await tryNow();
}

async function check(): Promise<void> {
  await updateDestination(seeded, sql`run_at = now() - interval '1 second'`);
  await runVerify(deps, { workspaceId, id: seeded.destinationId });
}

async function checkPastTheWindow(): Promise<void> {
  await owner.withActor(SYSTEM, (trx) =>
    sql`update destination_sends set opened_at = now() - interval '2 hours'
         where destination_id = ${seeded.destinationId}`.execute(trx),
  );
  fake.scriptVerify({ kind: 'inconclusive' });
  await check();
}

const asksPerson = () =>
  owner.withActor(SYSTEM, async (trx) => {
    const open = await openSends(trx, workspaceId, [seeded.destinationId]);
    return open.has(seeded.destinationId);
  });

describe('a refusal that only the next try can prove', () => {
  beforeEach(async () => {
    seeded = await seed({ appId: await createApp(`app-${crypto.randomUUID()}`) });
    await again(refusal(UNPROVEN));
    expect(await destination()).toMatchObject({
      state: 'retry_wait',
      state_reason: 'transient_error',
    });
  });

  it('is followed by a try that goes on with the working state', async () => {
    await again(LIVE);
    expect(fake.calls.at(-1)?.state).toEqual(UPLOADED);
    expect(await destination()).toMatchObject({ state: 'published' });
    expect(await record(seeded)).toMatchObject({ state: 'confirmed', remote_id: 'r-2' });
  });

  it('asks a person once the post is scheduled anew', async () => {
    expect(await asksPerson()).toBe(true);
    await updateDestination(seeded, sql`frozen_at = now() + interval '1 second'`);
    const before = publicSteps();
    await publish(seeded);
    expect(publicSteps()).toBe(before);
    expect(await destination()).not.toMatchObject({ state: 'published' });
  });

  it('leaves the post in doubt when the tries run out', async () => {
    await updateDestination(seeded, sql`attempt_count = 5`);
    await again(refusal(UNPROVEN));
    expect(await destination()).toMatchObject({ state: 'verifying' });
    fake.scriptVerify({ kind: 'absent' });
    await check();
    expect(await destination()).toMatchObject({
      state: 'failed',
      state_reason: 'attempts_exhausted',
    });
    expect(await asksPerson()).toBe(false);
  });

  it('stays in doubt after a later refusal that proves itself', async () => {
    await again(refusal({ kind: 'transient' }));
    expect(await destination()).toMatchObject({ state: 'retry_wait' });
    expect(await record(seeded)).toMatchObject({ state: 'open', refusal: { unproven: true } });
    await again(LIVE);
    expect(await destination()).toMatchObject({ state: 'published' });
  });
});

// What a check that finds nothing makes of the refusal that ended the schedule.
const AFTER_CHECK: readonly (readonly [string, () => ProviderError, string, string | null])[] = [
  [
    'a limit that ends after the deadline',
    () => ({
      kind: 'rate_limited',
      scope: 'account',
      resetAt: Temporal.Now.instant().add({ hours: 20 * 24 }),
      unproven: true,
    }),
    'rate_limit_beyond_deadline',
    null,
  ],
  ['a refusal for good', () => ({ kind: 'permanent', code: 'no' }), 'permanent_error', 'no'],
];

describe('a schedule that a later refusal ends', () => {
  it.each(AFTER_CHECK)('is not sent again after %s', async (_, error, reason, code) => {
    seeded = await seed({ appId: await createApp(`app-${crypto.randomUUID()}`) });
    await again(refusal(UNPROVEN));
    await again(refusal(error()));
    expect(await destination()).toMatchObject({ state: 'verifying', last_error_code: code });
    fake.scriptVerify({ kind: 'absent' });
    await check();
    expect(await destination()).toMatchObject({
      state: 'failed',
      state_reason: reason,
      last_error_code: code,
    });
    expect(await asksPerson()).toBe(false);
  });
});

const beforeSend = (error: ProviderError): FakeBehaviour => ({
  kind: 'fail',
  at: 'before_public',
  error,
});
const set = (assignment: Parameters<typeof updateDestination>[1]) => () =>
  updateDestination(seeded, assignment);
const channel = (status: string) => () => setAccount(seeded.accountId, sql`status = ${status}`);
const nothing = async () => undefined;
const TOO_LATE = sql`deadline_at = now() - interval '1 minute'`;

const during = (error: ProviderError, beforePublic: () => Promise<unknown>) =>
  ({ ...beforeSend(error), beforePublic }) as FakeBehaviour;
const askToCancel = set(sql`cancel_requested_at = now()`);
const crash = async () => {
  await updateDestination(
    seeded,
    sql`attempt_count = 6, lease_until = now() - interval '5 minutes'`,
  );
  await reapLeases(deps);
};

// Every way out of the wait for the next try that doesn't end with the post live.
const WAYS_OUT: readonly (readonly [
  string,
  () => Promise<unknown>,
  FakeBehaviour | null,
  string,
])[] = [
  ['the channel is disconnected', channel('disconnected'), null, 'blocked'],
  ['the app is switched off', () => setApp(seeded.accountId, 'misconfigured'), null, 'blocked'],
  ['it is too late', set(TOO_LATE), null, 'failed'],
  ['a person cancels it', set(sql`cancel_requested_at = now()`), null, 'canceled'],
  ['the tries run out', set(sql`attempt_count = 5`), refusal(UNPROVEN), 'unconfirmed'],
  ['the last try crashes', nothing, during({ kind: 'transient' }, crash), 'unconfirmed'],
  [
    'a person cancels it in a try that fails',
    nothing,
    during({ kind: 'transient' }, askToCancel),
    'unconfirmed',
  ],
  [
    'a person cancels it in a try whose sign-in is refused',
    nothing,
    during({ kind: 'auth_revoked' }, askToCancel),
    'unconfirmed',
  ],
  [
    'a person cancels it in a try that crashes',
    nothing,
    during({ kind: 'transient' }, async () => {
      await askToCancel();
      await crash();
    }),
    'unconfirmed',
  ],
  ['the file is gone', nothing, beforeSend({ kind: 'permanent', code: 'no_file' }), 'unconfirmed'],
  ['the sign-in is refused', nothing, beforeSend({ kind: 'auth_revoked' }), 'unconfirmed'],
  [
    'the network refuses it for good',
    nothing,
    refusal({ kind: 'permanent', code: 'no' }),
    'unconfirmed',
  ],
];

describe('a post that waits after such a refusal', () => {
  beforeEach(async () => {
    seeded = await seed({ appId: await createApp(`app-${crypto.randomUUID()}`) });
    await again(refusal(UNPROVEN));
  });

  it.each(WAYS_OUT)('still asks a person once %s', async (_, change, behaviour, state) => {
    await change();
    if (behaviour !== null) fake.script(behaviour);
    if ((await destination()).state === 'retry_wait') await tryNow();
    if ((await destination()).state === 'verifying') await checkPastTheWindow();
    expect(await destination()).toMatchObject({ state });
    expect(await asksPerson()).toBe(true);
    const inDoubt = state === 'blocked' || state === 'failed' ? 'sending' : 'unconfirmed';
    expect(await partStates(seeded)).toEqual([inDoubt]);
  });
});

async function laterPartWaits(): Promise<void> {
  allowParts();
  seeded = await seed({
    appId: await createApp(`app-${crypto.randomUUID()}`),
    items: [reply('two', 5), reply('three')],
  });
  await again(LIVE);
  await again(refusal(UNPROVEN));
  expect(await partStates(seeded)).toEqual(['confirmed', 'sending', 'pending']);
}

async function failedPosition(): Promise<unknown> {
  const { payload } = await owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('webhook_events')
      .select('payload')
      .where('subject_id', '=', seeded.destinationId)
      .where('type', '=', 'destination.failed')
      .executeTakeFirstOrThrow(),
  );
  return (payload as { data: { failed_item_position?: number } }).data.failed_item_position;
}

it('a later part in doubt that is stopped before its next try still says so', async () => {
  await laterPartWaits();
  await updateDestination(seeded, TOO_LATE);
  await tryNow();
  expect(await destination()).toMatchObject({ state: 'failed' });
  expect(await partStates(seeded)).toEqual(['confirmed', 'sending', 'pending']);
  expect(await failedPosition()).toBe(1);
  fake.configureChain({});
});

it('a later part in doubt is the only one whose item says so', async () => {
  await laterPartWaits();
  await again(beforeSend({ kind: 'permanent', code: 'no_file' }));
  expect(await destination()).toMatchObject({ state: 'verifying' });
  await checkPastTheWindow();
  expect(await destination()).toMatchObject({ state: 'unconfirmed' });
  expect(await partStates(seeded)).toEqual(['confirmed', 'unconfirmed', 'pending']);
  fake.configureChain({});
});

const FOR_GOOD: ProviderError = { kind: 'permanent', code: 'no', detail: 'not allowed' };
const REFUSED = { last_error_code: 'no', last_error_message: 'not allowed' };
const NO_ERROR = { last_error_code: null, last_error_message: null };

it('a post that a check finds live keeps no error of the refusal before', async () => {
  seeded = await seed({ appId: await createApp(`app-${crypto.randomUUID()}`) });
  await again(refusal(UNPROVEN));
  await again(refusal(FOR_GOOD));
  expect(await destination()).toMatchObject({ state: 'verifying', ...REFUSED });
  fake.scriptVerify({ kind: 'found', remoteId: 'r-2' });
  await check();
  expect(await destination()).toMatchObject({ state: 'published', ...NO_ERROR });
});

it('a post that a check frees for another try keeps no error of the try before', async () => {
  seeded = await seed({ appId: await createApp(`app-${crypto.randomUUID()}`) });
  await again(refusal(UNPROVEN));
  await again(beforeSend(FOR_GOOD));
  expect(await destination()).toMatchObject({ state: 'verifying', ...REFUSED });
  fake.scriptVerify({ kind: 'absent' });
  await check();
  expect(await destination()).toMatchObject({ state: 'retry_wait', ...NO_ERROR });
});

it('a post that a person is asked about keeps the error of its last try', async () => {
  seeded = await seed({ appId: await createApp(`app-${crypto.randomUUID()}`) });
  await again(refusal(UNPROVEN));
  await again(beforeSend(FOR_GOOD));
  await checkPastTheWindow();
  expect(await destination()).toMatchObject({ state: 'unconfirmed', ...REFUSED });
});

it.each([
  ['the tries have run out', 'attempts_exhausted', sql`attempt_count = 6`],
  ['it is too late', 'late_window_exceeded', TOO_LATE],
])(
  'a post that a check ends because %s keeps the error of its last try',
  async (_, reason, row) => {
    seeded = await seed({ appId: await createApp(`app-${crypto.randomUUID()}`) });
    await again(refusal(UNPROVEN));
    await again(beforeSend(FOR_GOOD));
    await updateDestination(seeded, row);
    fake.scriptVerify({ kind: 'absent' });
    await check();
    expect(await destination()).toMatchObject({
      state: 'failed',
      state_reason: reason,
      ...REFUSED,
    });
  },
);

it('a part confirmed late leaves no error, although the post still asks a person', async () => {
  allowParts();
  seeded = await seed({
    appId: await createApp(`app-${crypto.randomUUID()}`),
    items: [reply('two')],
  });
  const giveUp = async () => {
    await updateDestination(
      seeded,
      sql`version = version + 1, state = 'verifying', state_reason = 'ambiguous_response',
          lease_until = null`,
    );
    await updateDestination(
      seeded,
      sql`version = version + 1, state = 'unconfirmed', last_error_code = 'no',
          last_error_message = 'not allowed'`,
    );
  };
  await again({ ...LIVE, afterPublic: giveUp } as FakeBehaviour);
  fake.configureChain({});
  expect(await destination()).toMatchObject({ state: 'unconfirmed', ...NO_ERROR });
  expect(await partStates(seeded)).toEqual(['confirmed', 'pending']);
});

it('a part that a check finds live leaves no error to the parts after it', async () => {
  await laterPartWaits();
  await again(refusal(FOR_GOOD));
  expect(await destination()).toMatchObject({ state: 'verifying', ...REFUSED });
  fake.scriptVerify({ kind: 'found', remoteId: 'r-3' });
  await check();
  expect(await destination()).toMatchObject({ state: 'retry_wait', ...NO_ERROR });
  expect(await partStates(seeded)).toEqual(['confirmed', 'confirmed', 'pending']);
  fake.configureChain({});
});

it('a refusal that proves itself lets the post be scheduled anew without a question', async () => {
  seeded = await seed({ appId: await createApp(`app-${crypto.randomUUID()}`) });
  await again(refusal({ kind: 'transient' }));
  expect(await asksPerson()).toBe(false);
});

const holdBack = () =>
  owner.withActor({ kind: 'cli' }, (trx) =>
    sql`update post_destinations set restore_held = true where id = ${seeded.destinationId}`.execute(
      trx,
    ),
  );

async function loseApproval(): Promise<void> {
  await approveByPerson(seeded);
  await owner.withActor(SYSTEM, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await sql`update approval_request_destinations set content_hash = sha256('other')
               where destination_id = ${seeded.destinationId}`.execute(trx);
  });
}

async function confirmedResend(items: Parameters<typeof seed>[0] = {}): Promise<void> {
  seeded = await seed({ appId: await createApp(`app-${crypto.randomUUID()}`), ...items });
  if (items.items !== undefined) await again(LIVE);
  await again(refusal({ kind: 'ambiguous' }));
  await checkPastTheWindow();
  const sends = await sendsOf(owner, seeded.destinationId);
  const sendId = sends.find(({ state }) => state === 'open')?.send_id as string;
  await owner.withActor(SYSTEM, (trx) =>
    restartPublishProgress(trx, workspaceId, [seeded.destinationId]),
  );
  await updateDestination(
    seeded,
    sql`state = 'scheduled', state_reason = null, attempt_count = 0, frozen_at = now(),
        resend_send_id = ${sendId}, version = version + 1`,
  );
}

it.each([
  ['the step is refused', LIVE],
  ['the try fails', beforeSend({ kind: 'transient' })],
])('a confirmed re-send that is stopped before %s asks a person again', async (_, behaviour) => {
  await confirmedResend();
  const before = publicSteps();
  await again({ ...behaviour, beforePublic: askToCancel } as unknown as FakeBehaviour);
  expect(publicSteps()).toBe(before);
  expect(await destination()).toMatchObject({ state: 'unconfirmed' });
  expect(await partStates(seeded)).toEqual(['unconfirmed']);
  expect(await asksPerson()).toBe(true);
});

// `pending` is what an item says when the version before scheduled the re-send.
describe.each(['sending', 'pending'])('a confirmed re-send whose item is %s', (item) => {
  const itemNow = () =>
    owner.withActor(SYSTEM, (trx) =>
      sql`update destination_items set state = ${item}
           where destination_id = ${seeded.destinationId} and state = 'sending'`.execute(trx),
    );

  it.each([
    ...WAYS_OUT.filter(([, , behaviour]) => behaviour === null),
    ['a restore holds it', holdBack, null, 'blocked'] as const,
    ['its approval no longer counts', loseApproval, null, 'draft'] as const,
  ])('still says that it may be live once %s', async (_, change, _behaviour, state) => {
    await confirmedResend();
    await itemNow();
    await change();
    const before = publicSteps();
    await tryNow();
    expect(publicSteps()).toBe(before);
    expect(await destination()).toMatchObject({ state });
    expect(await partStates(seeded)).toEqual([state === 'canceled' ? 'unconfirmed' : 'sending']);
    expect(await asksPerson()).toBe(true);
  });

  it.each([
    ['the channel is disconnected', channel('disconnected'), 'blocked'],
    ['it is too late', set(TOO_LATE), 'failed'],
  ])('says so for a later part once %s', async (_, change, state) => {
    allowParts();
    await confirmedResend({ items: [reply('two', 5), reply('three')] });
    await itemNow();
    await change();
    await tryNow();
    fake.configureChain({});
    expect(await destination()).toMatchObject({ state });
    expect(await partStates(seeded)).toEqual(['confirmed', 'sending', 'pending']);
  });
});
