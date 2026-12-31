import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FakeBehaviour } from '../../steps/publish/testing/fake.ts';
import {
  CLI,
  createApp,
  deps,
  fake,
  fixture,
  owner,
  SYSTEM,
  seed,
  setPaused,
  startHarness,
  stopHarness,
  updateDestination,
} from '../../steps/publish/testing/harness.ts';
import type { Seeded } from '../../steps/publish/testing.ts';
import {
  invalid,
  publicSteps,
  record,
  refused,
  remake,
  run,
  SETTLED,
  setAccount,
  setApp,
  setContent,
  take,
} from './testing.ts';

const URL = 'https://fake.example.test/r-1';
const LIVE = { kind: 'publish', remoteId: 'r-1', url: URL } as const;

let test: TestDatabase;
let seeded: Seeded;

beforeAll(async () => {
  test = await startTestDatabase();
  await startHarness(test, 'ws-publish-run');
});

beforeEach(async () => {
  seeded = await seed({ appId: await createApp(`app-${crypto.randomUUID()}`) });
});

afterAll(async () => {
  await stopHarness();
  await test?.stop();
});

async function countSends(work: () => Promise<unknown>): Promise<number> {
  const before = publicSteps();
  await work();
  return publicSteps() - before;
}

function accountStatus() {
  return owner.withActor(SYSTEM, async (trx) => {
    const { rows } = await sql<{ status: string; app: string }>`
      select a.status, p.status as app from social_accounts a join provider_apps p on p.id = a.provider_app_id
       where a.id = ${seeded.accountId}
    `.execute(trx);
    return rows[0];
  });
}

// Each way the app's side can change under a run, and what the broker answers.
const CHANGES: readonly (readonly [string, () => Promise<unknown>, string])[] = [
  ['is cancelled', () => updateDestination(seeded, sql`cancel_requested_at = now()`), 'canceled'],
  ['lost its lease', () => updateDestination(seeded, sql`lease_until = now()`), 'lease_lost'],
  ['belongs to another attempt', () => take(seeded), 'fenced'],
  ['is paused with the whole instance', () => setPaused(true), 'paused'],
  [
    'has a channel that was switched off',
    () => setAccount(seeded.accountId, sql`status = 'disabled'`),
    'channel',
  ],
  ['has a misconfigured app', () => setApp(seeded.accountId, 'misconfigured'), 'app'],
];

describe('a send', () => {
  it('is recorded with its id and link, and sends nothing when asked for again', async () => {
    fake.script(LIVE);
    const attemptId = await take(seeded);
    const sent = await countSends(async () => {
      expect(await run(seeded, { attemptId })).toEqual(SETTLED);
      expect(await run(seeded, { attemptId })).toEqual(SETTLED);
      expect(await run(seeded)).toEqual(SETTLED);
    });
    expect(sent).toBe(1);
    expect(await record(seeded)).toMatchObject({
      state: 'confirmed',
      remote_id: 'r-1',
      remote_url: URL,
      attempt_id: attemptId,
    });
  });

  it('goes out once when two runs with one attempt id start together', async () => {
    fake.script(LIVE);
    const attemptId = await take(seeded);
    const sent = await countSends(async () => {
      const answers = await Promise.all([run(seeded, { attemptId }), run(seeded, { attemptId })]);
      expect(answers).toEqual([SETTLED, refused('running')]);
    });
    expect(sent).toBe(1);
  });

  it('is refused to a second broker once the first has opened it', async () => {
    const { broker } = fixture.publishWith({ providers: deps.providers });
    const attemptId = await take(seeded);
    fake.script({
      ...LIVE,
      afterPublic: async () => {
        expect(await run(seeded, { attemptId, broker })).toEqual(SETTLED);
      },
    });
    const sent = await countSends(() => run(seeded, { attemptId }));
    expect(sent).toBe(1);
    expect(await record(seeded)).toMatchObject({ state: 'confirmed' });
  });
});

describe('a post that', () => {
  it.each(CHANGES)('%s is not begun', async (_, change, reason) => {
    const attemptId = await take(seeded);
    await change();
    try {
      expect(
        await countSends(async () => {
          expect(await run(seeded, { attemptId })).toEqual(refused(reason));
        }),
      ).toBe(0);
      expect(await record(seeded)).toBeUndefined();
    } finally {
      await setPaused(false);
    }
  });

  it.each(CHANGES)('%s during the run is not opened', async (_, change, reason) => {
    fake.script({ ...LIVE, beforePublic: async () => void (await change()) });
    try {
      expect(
        await countSends(async () => {
          expect(await run(seeded)).toEqual(refused(reason));
        }),
      ).toBe(0);
      expect(await record(seeded)).toMatchObject({ state: 'ready', basis: 'new', send_id: null });
    } finally {
      await setPaused(false);
    }
  });
});

const ERROR = {
  message: 'said the network',
  scope: 'account',
  resetAt: Temporal.Now.instant().add({ hours: 1 }),
};

describe('what the network says', () => {
  it.each([
    ['permanent', 'before_public', { state: 'ready', basis: 'new', refusal: null }],
    ['permanent', 'after_public', { state: 'ready', basis: 'refused' }],
    ['rate_limited', 'after_public', { state: 'ready', basis: 'refused' }],
    ['transient', 'after_public', { state: 'ready', basis: 'refused' }],
    ['ambiguous', 'after_public', { state: 'open', refusal: null }],
    ['duplicate', 'after_public', { state: 'open', refusal: null }],
    ['auth_expired', 'after_public', { state: 'open', refusal: { kind: 'auth_expired' } }],
    ['auth_revoked', 'after_public', { state: 'open', refusal: { kind: 'auth_revoked' } }],
    ['app_config', 'after_public', { state: 'open', refusal: { kind: 'app_config' } }],
  ] as const)('%s, %s', async (kind, at, expected) => {
    fake.script({ kind: 'fail', at, error: { kind, code: 'x', ...ERROR } } as FakeBehaviour);
    const answer = await run(seeded);
    expect(answer).toMatchObject({
      kind: at === 'before_public' ? 'failed' : 'settled',
      error: { kind },
    });
    expect(await record(seeded)).toMatchObject(expected);
  });

  it('names an existing post as the duplicate, which confirms the part', async () => {
    fake.script({
      kind: 'fail',
      at: 'after_public',
      error: { kind: 'duplicate', remoteId: 'r-0', ...ERROR } as never,
    });
    expect(await run(seeded)).toEqual(SETTLED);
    expect(await record(seeded)).toMatchObject({ state: 'confirmed', remote_id: 'r-0' });
  });

  it.each([
    ['auth_revoked', { status: 'needs_reauth', app: 'active' }],
    ['app_config', { status: 'active', app: 'misconfigured' }],
  ])('flags what %s is about', async (kind, expected) => {
    fake.script({
      kind: 'fail',
      at: 'after_public',
      error: { kind, code: 'x', ...ERROR },
    } as never);
    await run(seeded);
    expect(await accountStatus()).toEqual(expected);
  });

  it('is still processing: the part stays as it was, with its working state', async () => {
    const checkpoint = { upload: 'u-1' };
    fake.script({ kind: 'pending', pollAfterMs: 5, checkpoint });
    expect(await run(seeded)).toEqual({ kind: 'pending', pollAfterMs: 5 });
    expect(await record(seeded)).toMatchObject({ state: 'ready', provider_state: checkpoint });
    fake.script({ kind: 'pending', pollAfterMs: 5, afterPublic: true });
    expect(await run(seeded)).toEqual({ kind: 'pending', pollAfterMs: 5 });
    expect(fake.calls.at(-1)?.state).toEqual(checkpoint);
    expect(await record(seeded)).toMatchObject({ state: 'open' });
  });
});

describe('a worker that goes away', () => {
  it('before the public step ends the run, and nothing is sent', async () => {
    const gone = new AbortController();
    fake.script({ ...LIVE, beforePublic: async () => gone.abort(new Error('gone')) });
    const sent = await countSends(async () => {
      await run(seeded, { gone: gone.signal });
      await vi.waitFor(() => expect(fake.calls.at(-1)?.events).toContain('refused'));
    });
    expect(sent).toBe(0);
    expect(await record(seeded)).toMatchObject({ state: 'ready' });
  });

  it('after it leaves the broker to record the result', async () => {
    const gone = new AbortController();
    fake.script({ ...LIVE, afterPublic: async () => gone.abort(new Error('gone')) });
    await run(seeded, { gone: gone.signal });
    await vi.waitFor(async () =>
      expect(await record(seeded)).toMatchObject({ state: 'confirmed', remote_id: 'r-1' }),
    );
  });
});

describe('a record that can’t be written', () => {
  const failing = (what: string) => owner.withActor(SYSTEM, (trx) => sql.raw(what).execute(trx));

  it('leaves the part open, so it is checked and never sent again', async () => {
    await failing(`
      create function refuse_confirm() returns trigger language plpgsql as
        $$ begin raise exception 'disk full'; end $$;
      create trigger refuse_confirm before update on destination_sends for each row
        when (new.state = 'confirmed' and new.remote_id = 'r-unwritten') execute function refuse_confirm();
    `);
    try {
      fake.script({ ...LIVE, remoteId: 'r-unwritten' });
      expect(await run(seeded)).toEqual({ kind: 'unknown' });
      expect(await record(seeded)).toMatchObject({ state: 'open', remote_id: null });
      expect(await countSends(async () => expect(await run(seeded)).toEqual(SETTLED))).toBe(0);
    } finally {
      await failing(
        'drop trigger refuse_confirm on destination_sends; drop function refuse_confirm()',
      );
    }
  });
});

// As an app would that somebody has taken over: the destination says something else than the record.
describe('a destination that changed under its record', () => {
  async function sentAs(behaviour: FakeBehaviour): Promise<void> {
    fake.script(behaviour);
    await run(seeded);
  }

  async function toOtherChannel(): Promise<void> {
    seeded = await remake(seeded);
  }

  const unclear = {
    kind: 'fail',
    at: 'after_public',
    error: { kind: 'ambiguous', ...ERROR },
  } as const;
  const denied = {
    kind: 'fail',
    at: 'after_public',
    error: { kind: 'transient', ...ERROR },
  } as const;

  it.each([
    ['live', LIVE],
    ['in doubt', unclear],
  ])('sends nothing on another channel while the part is %s', async (_, first) => {
    await sentAs(first);
    await toOtherChannel();
    expect(await countSends(async () => expect(await run(seeded)).toEqual(invalid))).toBe(0);
  });

  it('is sent on another channel when the network refused it, as a new part', async () => {
    await sentAs(denied);
    await toOtherChannel();
    fake.script(LIVE);
    expect(await run(seeded)).toEqual(SETTLED);
    expect(await record(seeded)).toMatchObject({ state: 'confirmed', refusal: null });
  });

  it('sends nothing for other content once the part is live', async () => {
    await sentAs(LIVE);
    await setContent(seeded);
    expect(await countSends(async () => expect(await run(seeded)).toEqual(invalid))).toBe(0);
  });

  it('sends nothing for other content while the part is in doubt (PUB-03)', async () => {
    await sentAs(unclear);
    await setContent(seeded);
    expect(await countSends(async () => expect(await run(seeded)).toEqual(SETTLED))).toBe(0);
  });

  it('sends the new content of a part that isn’t live, from an empty working state', async () => {
    await sentAs({ kind: 'pending', pollAfterMs: 5, checkpoint: { upload: 'u-1' } });
    await setContent(seeded);
    await sentAs(LIVE);
    expect(fake.calls.at(-1)?.state).toEqual({});
  });

  it('can’t name another network than its channel has', async () => {
    await expect(updateDestination(seeded, sql`provider = 'bluesky'`)).rejects.toThrow(
      /identity is immutable/,
    );
    await expect(
      remake(seeded, { accountId: seeded.accountId, provider: 'bluesky' }),
    ).rejects.toThrow(/fk_dest_account_provider/);
  });
});

it('logs a result that could not be saved without the secrets in it', async () => {
  const lines: string[] = [];
  const logger = pino({}, { write: (line: string) => void lines.push(line) });
  const { broker } = fixture.publishWith({ providers: deps.providers, logger });
  const constraint = (change: string) =>
    owner.withActor(CLI, (trx) => sql.raw(`alter table destination_sends ${change}`).execute(trx));
  await constraint("add constraint no_result check (state <> 'confirmed') not valid");
  fake.script({ kind: 'publish', remoteId: 'id-fake-token' });
  try {
    expect(await run(seeded, { broker })).not.toEqual(SETTLED);
  } finally {
    await constraint('drop constraint no_result');
  }
  const line = lines.find((one) => one.includes('has no record'));
  expect(line).toContain('id-[removed]');
  expect(lines.join('')).not.toContain('fake-token');
});
