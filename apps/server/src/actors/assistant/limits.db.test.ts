import { randomUUID } from 'node:crypto';
import { encodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  BASE,
  errorOf,
  expectError,
  provisionTestWorkspace,
  requestAs,
} from '../../base/http/testing.ts';
import {
  accountA,
  CLI,
  call,
  db,
  owner,
  ownerAuth,
  ownerId,
  SYSTEM,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import type { Reply } from './testing/fake-model.ts';
import { FAKE_COST, FAKE_MOST, proposing } from './testing/fake-model.ts';
import {
  type AssistantInstance,
  answerOf,
  brief,
  detailOf,
  forgetRuns,
  instance,
  member,
  monthKey,
  optIn,
  ownerCookie,
  propose,
  spent,
  startAssistant,
  type TestMember,
} from './testing/rig.ts';

let test: TestDatabase;
let otherWorkspace: string;
let otherAccount: string;
const members: TestMember[] = [];

beforeAll(async () => {
  test = await startTestDatabase();
  await startAssistant(test);
  otherWorkspace = await provisionTestWorkspace(db, ownerId, 'ws-other-limits');
  await optIn(otherWorkspace);
  otherAccount = await owner.withActor(CLI, async (trx) => {
    const { provider, provider_app_id } = await trx
      .selectFrom('social_accounts')
      .select(['provider', 'provider_app_id'])
      .limit(1)
      .executeTakeFirstOrThrow();
    const { id } = await trx
      .insertInto('social_accounts')
      .values({
        workspace_id: otherWorkspace,
        provider,
        provider_app_id,
        provider_account_id: 'other-limits',
        account_kind: 'profile',
        display_name: 'Other',
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    return encodePublicId('socialAccount', id);
  });
  for (let index = 0; index < 10; index += 1) {
    const workspace = index < 5 ? workspaceId : otherWorkspace;
    members.push(await member(`limits-${index}`, { workspace }));
  }
});

beforeEach(forgetRuns);

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function askAs(server: AssistantInstance, index: number): Promise<Response> {
  const auth = members[index % 10]?.auth ?? { cookie: '' };
  return index % 10 < 5
    ? propose(server, brief([accountA]), { auth })
    : propose(server, brief([otherAccount]), { auth, workspace: otherWorkspace });
}

function atFullCost(reply: Reply = proposing()): Reply {
  return async (asked, signal) => ({ ...(await reply(asked, signal)), cost: 'unknown' });
}

async function seedRuns(count: number, minutesAgo: number, who: { id: string }) {
  await owner.withActor(SYSTEM, (trx) =>
    trx
      .insertInto('assistant_runs')
      .values(
        Array.from({ length: count }, () => ({
          workspace_id: workspaceId,
          user_id: who.id,
          idempotency_key: randomUUID(),
          request_hash: Buffer.alloc(32),
          state: 'failed',
          month: '2027-01-01',
          reserved_micro_usd: 1,
          cost_micro_usd: 0,
          model: 'fake-model',
          created_at: sql<Date>`now() - make_interval(mins => ${minutesAgo})`,
          ended_at: sql<Date>`now()`,
        })),
      )
      .execute(),
  );
}

async function limitOf(response: Response) {
  expect((await errorOf(response)).code).toBe('rate_limited');
  expect(response.status).toBe(429);
  return Number(response.headers.get('retry-after'));
}

function first(): TestMember {
  const [one] = members;
  if (one === undefined) throw new Error('no member');
  return one;
}

describe('the cap', () => {
  it.each([
    ['the first of the month', false],
    ['later in the month', true],
  ])('lets exactly three of twenty calls at once through, %s (AI-03)', async (_, begun) => {
    const server = instance({ monthlyCapUsd: 3 });
    server.model.reply = atFullCost();
    if (begun) {
      const cheap = instance({ monthlyCapUsd: 3 });
      cheap.model.reply = () => ({ reason: 'busy', cost: 'nothing', cause: '' });
      await answerOf(await askAs(cheap, 0));
      expect(await spent()).toBe(0);
    }
    const responses = await Promise.all(Array.from({ length: 20 }, (_, i) => askAs(server, i)));
    const refused = responses.filter(({ status }) => status !== 200);
    expect(server.model.asked).toHaveLength(3);
    expect(refused).toHaveLength(17);
    for (const response of refused) {
      expect(await detailOf(response)).toEqual([422, 'workspace', 'cap_reached']);
    }
    expect(await spent()).toBe(3 * FAKE_MOST);
  });

  it('lets no call through when it is below one reservation, or 0', async () => {
    const server = instance({ monthlyCapUsd: 0 });
    expect(await detailOf(await askAs(server, 0))).toEqual([422, 'workspace', 'cap_reached']);
    expect(server.model.asked).toEqual([]);
    expect(await spent()).toBeNull();
  });

  it('frees what a call did not use', async () => {
    const server = instance({ monthlyCapUsd: 1 });
    server.model.reply = () => ({ reason: 'busy', cost: 'nothing', cause: '' });
    for (let index = 0; index < 5; index += 1) await answerOf(await askAs(server, index));
    expect(server.model.asked).toHaveLength(5);
  });

  it('warns the operator once over 80% and once at the cap', async () => {
    const server = instance({ monthlyCapUsd: 1 });
    server.model.reply = atFullCost();
    for (let index = 0; index < 4; index += 1) await askAs(server, index);
    const warnings = server.logs.filter((line) => line.includes('"level":40'));
    expect(warnings).toHaveLength(2);
    expect(warnings[0]).toContain('80%');
    expect(warnings[1]).toContain('cap is reached');
  });

  it('survives the clean-up of idle rows until the month is over', async () => {
    const server = instance();
    await answerOf(await askAs(server, 0));
    const purge = () =>
      owner.withActor(SYSTEM, async (trx) => {
        await sql`update rate_buckets set updated_at = now() - interval '31 days'
          where key = ${monthKey()}`.execute(trx);
        await sql`select * from purge_instance_retention(1000)`.execute(trx);
      });
    await purge();
    expect(await spent()).toBe(FAKE_COST.microUsd);
  });
});

function holding(server: AssistantInstance): () => void {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.model.reply = async (asked, signal) => {
    await held;
    return await proposing()(asked, signal);
  };
  return release;
}

describe('requests at the same moment', () => {
  it('make one call when they share a new key', async () => {
    const server = instance();
    const release = holding(server);
    const key = randomUUID();
    const { auth } = first();
    let waiting = 4;
    const asking = Array.from({ length: waiting }, async () => {
      const response = await propose(server, brief([accountA]), { auth, key });
      waiting -= 1;
      if (waiting === 1) release();
      return response;
    });
    const responses = await Promise.all(asking);
    const refused = responses.filter(({ status }) => status !== 200);
    expect(refused).toHaveLength(3);
    for (const response of refused) await expectError(response, 409, 'conflict');
    expect(server.model.asked).toHaveLength(1);
  });

  it('make three calls when one member sends six', async () => {
    const server = instance();
    const release = holding(server);
    let refused = 0;
    const asking = Array.from({ length: 6 }, async () => {
      const response = await askAs(server, 0);
      if (response.status === 429) refused += 1;
      if (refused === 3) release();
      return response.status;
    });
    expect((await Promise.all(asking)).toSorted()).toEqual([200, 200, 200, 429, 429, 429]);
    expect(server.model.asked).toHaveLength(3);
  });
});

describe('the limits', () => {
  it('refuse a member’s fourth call at once, and nobody else’s', async () => {
    const server = instance();
    const release = holding(server);
    const running = [askAs(server, 0), askAs(server, 0), askAs(server, 0)];
    await expect.poll(() => server.model.asked.length).toBe(3);
    expect(await limitOf(await askAs(server, 0))).toBe(5);
    const other = askAs(server, 1);
    await expect.poll(() => server.model.asked.length).toBe(4);
    release();
    for (const response of await Promise.all([...running, other])) await answerOf(response);
  });

  it.each([
    ['30 in an hour', 30, 20, 40 * 60],
    ['60 in a day', 60, 120, 22 * 3_600],
  ])('refuse a member after %s, and say until when', async (_, count, minutesAgo, wait) => {
    const server = instance();
    await seedRuns(count - 1, minutesAgo, first());
    await answerOf(await askAs(server, 0));
    await seedRuns(1, minutesAgo, first());
    const seconds = await limitOf(await askAs(server, 0));
    expect(seconds).toBeGreaterThan(wait - 60);
    expect(seconds).toBeLessThanOrEqual(wait);
    await answerOf(await askAs(server, 1));
    expect(server.model.asked).toHaveLength(2);
  });

  it('refuse a whole workspace after 200 in a day, and no other one', async () => {
    const server = instance();
    for (const who of members.slice(1, 5)) await seedRuns(50, 180, who);
    expect(await limitOf(await askAs(server, 0))).toBeGreaterThan(20 * 3_600);
    await answerOf(await askAs(server, 5));
  });

  it('forget a call after a day', async () => {
    await seedRuns(60, 24 * 60 + 1, first());
    await answerOf(await askAs(instance(), 0));
  });
});

describe('Settings → System', () => {
  it.each([
    ['ok', 0.8],
    ['near', 0.81],
    ['reached', 1],
  ])('says %s at %d of the cap', async (level, share) => {
    const server = instance({ monthlyCapUsd: 1 });
    server.model.reply = () => {
      const cost = { ...FAKE_COST, microUsd: share * 1_000_000 };
      return { reason: 'declined', cost, cause: '' };
    };
    await answerOf(await askAs(server, 0));
    const url = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/system`;
    const response = await requestAs(server.app, ownerCookie, { method: 'GET', url });
    expect(await response.json()).toMatchObject({ assistant: { level } });
  });

  it('shows an instance admin the model, the sum and the cap', async () => {
    const server = instance({ monthlyCapUsd: 5 });
    await answerOf(await askAs(server, 0));
    const url = `${BASE}/v1/workspaces/${encodePublicId('workspace', workspaceId)}/system`;
    const response = await requestAs(server.app, ownerCookie, { method: 'GET', url });
    expect(await response.json()).toMatchObject({
      assistant: {
        model: 'fake-model',
        month: monthKey().slice(-7),
        spentUsdMicros: FAKE_COST.microUsd,
        capUsdMicros: 5_000_000,
        level: 'ok',
      },
    });
    const without = await call('GET', 'system', ownerAuth);
    expect(await without.json()).toMatchObject({ assistant: null });
  });
});
