import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PostDto } from '../read/dto.ts';
import {
  accountB,
  CLI,
  create,
  db,
  draft,
  internal,
  jobRunAt,
  owner,
  ownerAuth,
  SYSTEM,
  scheduled,
  startPosts,
  stopPosts,
  TZ,
} from '../testing.ts';
import { recomputeTimes } from './tz-recompute.ts';

const OLD_TZDB = '2000a';
const logger = pino({ level: 'silent' });

let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
});

afterEach(async () => {
  await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('post_destinations')
      .set({ tzdb_version: process.versions.tz })
      .where('state', '=', 'scheduled')
      .execute(),
  );
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function destinationOf(post: PostDto) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('post_destinations')
      .selectAll()
      .where('post_id', '=', internal(post.id))
      .executeTakeFirstOrThrow(),
  );
}

async function resolvedByOldTzdb(id: string): Promise<void> {
  await owner.withActor(SYSTEM, (trx) =>
    sql`update post_destinations
           set tzdb_version = ${OLD_TZDB},
               scheduled_at = scheduled_at - interval '1 hour',
               run_at = run_at - interval '1 hour',
               deadline_at = deadline_at - interval '1 hour'
         where id = ${id}`.execute(trx),
  );
  await owner.withActor(CLI, (trx) =>
    sql`update graphile_worker._private_jobs set run_at = run_at - interval '1 hour'
         where key = ${`dest:${id}`}`.execute(trx),
  );
}

async function claimedWithOldTzdb(id: string): Promise<void> {
  await owner.withActor(SYSTEM, (trx) =>
    sql`update post_destinations
           set state = 'publishing', version = version + 1, tzdb_version = ${OLD_TZDB},
               lease_until = now() + interval '120 seconds', claimed_attempt_id = uuidv7()
         where id = ${id}`.execute(trx),
  );
}

function moves(ids: readonly string[]) {
  return owner.withActor(SYSTEM, (trx) =>
    trx
      .selectFrom('audit_events')
      .select(['resource_id', 'post_id', 'post_version', 'social_account_ids'])
      .select(['actor_kind', 'actor_id', 'surface', 'outcome', 'error_code', 'args_summary'])
      .where('action', '=', 'destination.time_recomputed')
      .where('resource_id', 'in', ids)
      .execute(),
  );
}

describe('tz_recompute', () => {
  it('leaves the open parts of a live destination at the time a person chose', async () => {
    const post = await scheduled(await create(ownerAuth, draft()));
    const { id } = await destinationOf(post);
    await resolvedByOldTzdb(id);
    await owner.withActor(SYSTEM, (trx) =>
      sql`update post_destinations set published_at = now(), run_at = now() + interval '1 day'
           where id = ${id}`.execute(trx),
    );
    const before = await destinationOf(post);
    expect(await recomputeTimes(db, logger)).toContain('checked 0, moved 0');
    expect(await destinationOf(post)).toEqual(before);
  });

  describe('while a restore is on hold (RES-02)', () => {
    beforeEach(async () => {
      await owner.withActor(CLI, (trx) =>
        sql`insert into instance_state (instance_id, publishing_paused, paused_reason)
            values (gen_random_uuid(), true, 'restore_quarantine')`.execute(trx),
      );
    });

    afterEach(async () => {
      await owner.withActor(CLI, (trx) => sql`delete from instance_state`.execute(trx));
    });

    async function dueIn(id: string, hours: number): Promise<void> {
      await owner.withActor(SYSTEM, (trx) =>
        sql`update post_destinations
               set tzdb_version = ${OLD_TZDB}, scheduled_at = date_trunc('hour', now()) + make_interval(hours => ${hours}),
                   run_at = date_trunc('hour', now()) + make_interval(hours => ${hours}),
                   deadline_at = now() + interval '9 days'
             where id = ${id}`.execute(trx),
      );
    }

    it('makes a post due whose time would move by the new rules, so that nobody moves it unasked', async () => {
      const post = await scheduled(await create(ownerAuth, draft()));
      const { id, version } = await destinationOf(post);
      await dueIn(id, 20);
      expect(await recomputeTimes(db, logger)).toContain('checked 1, moved 0');
      expect(await destinationOf(post)).toMatchObject({
        state: 'scheduled',
        version: version + 1,
        tzdb_version: OLD_TZDB,
      });
      const { rows } = await owner.withActor(SYSTEM, (trx) =>
        sql<{ doubt: boolean }>`select restore_in_doubt(restore_held, state, run_at) as doubt
                                  from post_destinations where id = ${id}`.execute(trx),
      );
      expect(rows).toEqual([{ doubt: true }]);
      expect(await recomputeTimes(db, logger)).toContain('checked 0, moved 0');
    });

    it('moves a post due later, which cannot have gone out yet, and stamps one that stays', async () => {
      const later = await scheduled(await create(ownerAuth, draft()));
      const staying = await scheduled(await create(ownerAuth, draft()));
      await dueIn((await destinationOf(later)).id, 30);
      const { id } = await destinationOf(staying);
      await owner.withActor(SYSTEM, (trx) =>
        sql`update post_destinations
               set tzdb_version = ${OLD_TZDB}, scheduled_tz = 'UTC',
                   scheduled_local = to_char((date_trunc('hour', now()) + interval '20 hours') at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS')::timestamp,
                   scheduled_at = date_trunc('hour', now()) + interval '20 hours',
                   run_at = date_trunc('hour', now()) + interval '20 hours'
             where id = ${id}`.execute(trx),
      );
      const { run_at } = await destinationOf(staying);
      expect(await recomputeTimes(db, logger)).toContain('checked 2, moved 1');
      expect(await destinationOf(staying)).toMatchObject({
        run_at,
        tzdb_version: process.versions.tz,
      });
    });
  });

  it('tzdata_update_recompute: re-derives the instants from the wall time', async () => {
    const post = await scheduled(await create(ownerAuth, draft()));
    const sending = await scheduled(await create(ownerAuth, draft(accountB)));
    const before = await destinationOf(post);
    await resolvedByOldTzdb(before.id);
    const busy = await destinationOf(sending);
    await claimedWithOldTzdb(busy.id);

    expect(await recomputeTimes(db, logger)).toContain('checked 1, moved 1');

    const local = Temporal.PlainDateTime.from(post.scheduleLocal ?? '');
    const at = local.toZonedDateTime(TZ).toInstant();
    const after = await destinationOf(post);
    expect(after).toMatchObject({
      state: 'scheduled',
      tz_resolution: 'exact',
      tzdb_version: process.versions.tz,
      scheduled_local: before.scheduled_local,
    });
    expect(after.scheduled_at?.getTime()).toBe(at.epochMilliseconds);
    expect(after.run_at?.getTime()).toBe(at.epochMilliseconds);
    expect(after.deadline_at?.getTime()).toBe(before.deadline_at?.getTime());
    expect((await jobRunAt(after.id))?.getTime()).toBe(at.epochMilliseconds);
    expect(await destinationOf(sending)).toMatchObject({
      state: 'publishing',
      tzdb_version: OLD_TZDB,
      scheduled_at: busy.scheduled_at,
    });

    expect(await recomputeTimes(db, logger)).toContain('checked 0, moved 0');
    expect((await destinationOf(post)).version).toBe(after.version);
  });

  it('names the worker, the old time and the new one for each time it moves', async () => {
    const post = await scheduled(await create(ownerAuth, draft()));
    const before = await destinationOf(post);
    await resolvedByOldTzdb(before.id);
    const old = await destinationOf(post);

    await recomputeTimes(db, logger);
    await recomputeTimes(db, logger);

    const at = (date: Date | null) => Temporal.Instant.from(date?.toISOString() ?? '').toString();
    expect(await moves([before.id])).toEqual([
      {
        resource_id: before.id,
        post_id: before.post_id,
        post_version: before.frozen_post_version,
        social_account_ids: [before.social_account_id],
        actor_kind: 'system',
        actor_id: null,
        surface: 'worker',
        outcome: 'ok',
        error_code: null,
        args_summary: {
          from: at(old.scheduled_at),
          to: at(before.scheduled_at),
          tzdb_version: process.versions.tz,
        },
      },
    ]);
  });

  it('leaves a past-due post alone after a restore, since it may have gone out (ADR-0020)', async () => {
    const post = await scheduled(await create(ownerAuth, draft()));
    const { id } = await destinationOf(post);
    await owner.withActor(SYSTEM, (trx) =>
      sql`update post_destinations
             set tzdb_version = ${OLD_TZDB}, scheduled_at = now() - interval '10 minutes',
                 run_at = now() - interval '10 minutes' where id = ${id}`.execute(trx),
    );
    const before = await destinationOf(post);
    await owner.withActor(CLI, (trx) =>
      sql`insert into instance_state (instance_id, publishing_paused, paused_reason)
          values (gen_random_uuid(), true, 'restore_quarantine')`.execute(trx),
    );
    try {
      expect(await recomputeTimes(db, logger)).toContain('checked 0, moved 0');
      expect(await destinationOf(post)).toEqual(before);
    } finally {
      await owner.withActor(CLI, (trx) => sql`delete from instance_state`.execute(trx));
    }
    expect(await recomputeTimes(db, logger)).toContain('checked 1, moved 1');
  });

  it('writes no audit row when the new rules give the same time', async () => {
    const same = await destinationOf(await scheduled(await create(ownerAuth, draft())));
    await owner.withActor(SYSTEM, (trx) =>
      trx
        .updateTable('post_destinations')
        .set({ tzdb_version: OLD_TZDB })
        .where('id', '=', same.id)
        .execute(),
    );
    expect(await recomputeTimes(db, logger)).toContain('checked 1, moved 0');
    expect(await moves([same.id])).toEqual([]);
  });

  it('recomputes the rest of the batch when one row cannot be resolved', async () => {
    const good = await destinationOf(await scheduled(await create(ownerAuth, draft())));
    const bad = await destinationOf(await scheduled(await create(ownerAuth, draft(accountB))));
    await resolvedByOldTzdb(good.id);
    await resolvedByOldTzdb(bad.id);
    await owner.withActor(SYSTEM, (trx) =>
      sql`update post_destinations set scheduled_tz = 'Mars/Olympus' where id = ${bad.id}`.execute(
        trx,
      ),
    );

    await expect(recomputeTimes(db, logger)).rejects.toThrow('checked 2, moved 1, failed 1');

    const fixed = await owner.withActor(SYSTEM, (trx) =>
      trx
        .selectFrom('post_destinations')
        .select(['id', 'scheduled_at', 'tzdb_version'])
        .where('id', 'in', [good.id, bad.id])
        .execute(),
    );
    const byId = new Map(fixed.map((row) => [row.id, row]));
    expect(byId.get(good.id)).toMatchObject({
      tzdb_version: process.versions.tz,
      scheduled_at: good.scheduled_at,
    });
    expect(byId.get(bad.id)?.tzdb_version).toBe(OLD_TZDB);
    expect((await moves([good.id, bad.id])).map((row) => row.resource_id)).toEqual([good.id]);
  });
});
