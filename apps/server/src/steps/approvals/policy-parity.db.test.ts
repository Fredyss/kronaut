import { decodePublicId } from '@kronaut/core';
import type { Actor, TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { linkIdOf, makeLink } from '../../actors/review-links/reviewer/testing.ts';
import type { PostDto } from '../../flow/posts/read/dto.ts';
import {
  accountA,
  accountB,
  CLI,
  create,
  db,
  doc,
  insertAccount,
  internal,
  owner,
  ownerAuth,
  ownerId,
  requested,
  SYSTEM,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../flow/posts/testing.ts';
import { postPolicy } from '../../policy/approval-policy/policy.ts';
import { assign, type BrandDto, internalBrand, newBrand } from '../brands/testing.ts';
import type { ApprovalRequestDto } from './dto.ts';
import { addMember, decided, type Member, openRequestOf } from './testing.ts';

interface Row {
  readonly mode: 'none' | 'required';
  readonly required_approvals: number;
  readonly allow_self_approval: boolean;
  readonly allow_reviewer_links: boolean;
}

interface Live {
  readonly workspace: Row | null;
  readonly strict?: Row;
  readonly loose?: Row;
}

type Channel = 'A' | 'B' | 'C';

interface Outcome {
  readonly needed: number;
  readonly self: boolean;
  readonly reviewers: boolean;
}

interface Case {
  readonly name: string;
  readonly channels: readonly Channel[];
  readonly canceled?: Channel;
  readonly live: Live;
  readonly expected: Outcome;
}

function row(mode: Row['mode'], requiredApprovals: number, flags: Partial<Row> = {}): Row {
  return {
    mode,
    required_approvals: requiredApprovals,
    allow_self_approval: true,
    allow_reviewer_links: true,
    ...flags,
  };
}

const AT_REQUEST: Live = { workspace: row('required', 1) };
const OPEN_FLAGS = { self: true, reviewers: true };

const CASES: readonly Case[] = [
  {
    name: 'one required source',
    channels: ['C'],
    live: { workspace: row('required', 2) },
    expected: { needed: 2, ...OPEN_FLAGS },
  },
  {
    name: 'a required and an exempt source',
    channels: ['A', 'C'],
    live: { workspace: row('none', 3), strict: row('required', 2) },
    expected: { needed: 2, ...OPEN_FLAGS },
  },
  {
    name: 'two required sources with different counts',
    channels: ['A', 'B'],
    live: { workspace: row('required', 1), strict: row('required', 2), loose: row('required', 3) },
    expected: { needed: 3, ...OPEN_FLAGS },
  },
  {
    name: 'every source exempt',
    channels: ['A', 'C'],
    live: { workspace: row('none', 2), strict: row('none', 3) },
    expected: { needed: 1, ...OPEN_FLAGS },
  },
  {
    name: 'no workspace row',
    channels: ['C'],
    live: { workspace: null },
    expected: { needed: 1, self: false, reviewers: false },
  },
  {
    name: 'self-approval allowed by one source only',
    channels: ['A', 'C'],
    live: {
      workspace: row('required', 1, { allow_self_approval: false }),
      strict: row('required', 1),
    },
    expected: { needed: 1, self: false, reviewers: true },
  },
  {
    name: 'reviewer links allowed by one source only',
    channels: ['A', 'C'],
    live: {
      workspace: row('required', 1),
      strict: row('required', 1, { allow_reviewer_links: false }),
    },
    expected: { needed: 1, self: true, reviewers: false },
  },
  {
    name: 'a canceled destination',
    channels: ['A', 'C'],
    canceled: 'A',
    live: {
      workspace: row('required', 1),
      strict: row('required', 3, { allow_self_approval: false, allow_reviewer_links: false }),
    },
    expected: { needed: 1, ...OPEN_FLAGS },
  },
];

let test: TestDatabase;
let accountC: string;
let strict: BrandDto;
let loose: BrandDto;
let maker: Member;
let voters: Member[];

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  accountC = await insertAccount('Parity C');
  strict = await newBrand('Parity strict');
  loose = await newBrand('Parity loose');
  await assign(accountA, strict);
  await assign(accountB, loose);
  maker = await addMember('parity-maker', true);
  voters = [
    await addMember('parity-first', true),
    await addMember('parity-second', true),
    await addMember('parity-third', true),
  ];
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

function accountOf(channel: Channel): string {
  return { A: accountA, B: accountB, C: accountC }[channel];
}

async function writePolicies(live: Live): Promise<void> {
  const scoped: [string | null, Row | null | undefined][] = [
    [null, live.workspace],
    [internalBrand(strict), live.strict],
    [internalBrand(loose), live.loose],
  ];
  const rows = scoped.flatMap(([brandId, values]) =>
    values ? [{ workspace_id: workspaceId, brand_id: brandId, ...values }] : [],
  );
  await owner.withActor(CLI, async (trx) => {
    await trx.deleteFrom('approval_policies').where('workspace_id', '=', workspaceId).execute();
    if (rows.length > 0) await trx.insertInto('approval_policies').values(rows).execute();
  });
}

async function cancel(post: PostDto, channel: Channel): Promise<void> {
  const destination = post.destinations.find((d) => d.accountId === accountOf(channel));
  const id = decodePublicId('destination', destination?.id ?? '') ?? '';
  const result = await owner.withActor(SYSTEM, (trx) =>
    trx
      .updateTable('post_destinations')
      .set((eb) => ({ state: 'canceled', version: eb('version', '+', 1) }))
      .where('id', '=', id)
      .executeTakeFirst(),
  );
  expect(result.numUpdatedRows).toBe(1n);
}

class Rollback extends Error {
  readonly value: boolean;
  constructor(value: boolean) {
    super('rollback');
    this.value = value;
  }
}

async function rolledBack(actor: Actor, fn: (trx: TenantDb) => Promise<boolean>): Promise<boolean> {
  const ended = await db
    .withTenant(workspaceId, actor, async (trx) => {
      throw new Rollback(await fn(trx));
    })
    .catch((err: unknown) => err);
  if (ended instanceof Rollback) return ended.value;
  throw ended;
}

async function oneVoteCounts(trx: TenantDb, requestId: string): Promise<boolean> {
  const { rows } = await sql<{
    n: number;
  }>`select approval_qualifying_votes(${workspaceId}, ${requestId}) as n`.execute(trx);
  return rows[0]?.n === 1;
}

function selfVoteCounts(requestId: string): Promise<boolean> {
  return rolledBack({ kind: 'user', id: ownerId }, async (trx) => {
    await trx
      .insertInto('approval_decisions')
      .values({
        workspace_id: workspaceId,
        request_id: requestId,
        decision: 'approve',
        approver_kind: 'user',
        user_id: ownerId,
        session_reauth_at: new Date(),
      })
      .execute();
    return await oneVoteCounts(trx, requestId);
  });
}

function reviewerVoteCounts(requestId: string, linkId: string, email: string): Promise<boolean> {
  return rolledBack({ kind: 'reviewer', id: linkId }, async (trx) => {
    await trx
      .insertInto('approval_decisions')
      .values({
        workspace_id: workspaceId,
        request_id: requestId,
        decision: 'approve',
        approver_kind: 'reviewer',
        review_link_id: linkId,
        reviewer_email: email,
        reviewer_email_normalized: email,
        otp_verified_at: new Date(),
      })
      .execute();
    return await oneVoteCounts(trx, requestId);
  });
}

function guardAccepts(voter: Member, requestId: string): Promise<boolean> {
  return rolledBack({ kind: 'user', id: voter.id }, async (trx) => {
    try {
      await trx
        .updateTable('approval_requests')
        .set({ state: 'approved', resolved_at: sql<Date>`now()` })
        .where('id', '=', requestId)
        .execute();
      return true;
    } catch (err) {
      if (err instanceof Error && 'code' in err && err.code === 'KR004') return false;
      throw err;
    }
  });
}

async function approvalsNeeded(request: ApprovalRequestDto, requestId: string) {
  let guard: number | undefined;
  for (const [index, voter] of voters.entries()) {
    const votes = index + 1;
    if ((await decided(request, 'approve', voter.auth)).state === 'approved') {
      return { settle: votes, guard: guard ?? votes };
    }
    if (guard === undefined && (await guardAccepts(voter, requestId))) guard = votes;
  }
  const never = voters.length + 1;
  return { settle: never, guard: guard ?? never };
}

async function measured(c: Case): Promise<{ ts: Outcome; sql: Outcome }> {
  await writePolicies(AT_REQUEST);
  const post = await create(ownerAuth, {
    items: [{ doc: doc(c.name) }],
    destinations: c.channels.map((channel) => ({
      accountId: accountOf(channel),
      publishType: 'post',
    })),
  });
  if (c.canceled !== undefined) await cancel(post, c.canceled);
  const request = await openRequestOf(await requested(post));
  const email = `client-${CASES.indexOf(c)}@outside.test`;
  const link = await makeLink(maker.auth, [post.id], { inviteeEmail: email });
  await writePolicies(c.live);
  const requestId = decodePublicId('approvalRequest', request.id) ?? '';
  const policy = await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, (trx) =>
    postPolicy(trx, workspaceId, internal(post.id)),
  );
  const self = await selfVoteCounts(requestId);
  const reviewers = await reviewerVoteCounts(requestId, linkIdOf(link), email);
  const needed = await approvalsNeeded(request, requestId);
  return {
    ts: {
      needed: needed.settle,
      self: policy.allowSelfApproval,
      reviewers: policy.allowReviewerLinks,
    },
    sql: { needed: needed.guard, self, reviewers },
  };
}

describe('the server and the database combine approval policies alike', () => {
  it.each(CASES)('$name', async (c) => {
    expect(await measured(c)).toEqual({ ts: c.expected, sql: c.expected });
  });
});
