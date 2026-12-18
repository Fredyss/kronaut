import { decodePublicId } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  allowReviewers,
  linkIdOf,
  makeLink,
} from '../../../actors/review-links/reviewer/testing.ts';
import {
  accountA,
  accountB,
  create,
  db,
  doc,
  owner,
  ownerAuth,
  ownerId,
  requested,
  SYSTEM,
  startPosts,
  stopPosts,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import {
  addMember,
  type Member,
  openRequestOf,
  setPolicy,
} from '../../../steps/approvals/testing.ts';
import { assign, internalBrand, newBrand } from '../../../steps/brands/testing.ts';
import { reviewerVoteCounts } from './testing.ts';

interface Flags {
  readonly self?: boolean;
  readonly reviewers?: boolean;
}

interface Arranged {
  readonly linkId: string;
  readonly creator: Member;
  readonly email: string;
  readonly label: string;
}

interface Case {
  readonly name: string;
  readonly expected: boolean;
  readonly creator?: 'requester';
  readonly atRequest?: Flags;
  readonly live?: Flags;
  readonly change?: (arranged: Arranged) => Promise<void>;
}

let test: TestDatabase;
let brandId: string;
let locationId: string;
let counter = 0;

const idOf = (channel: string): string => decodePublicId('socialAccount', channel) ?? '';

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  const brand = await newBrand('Vote brand');
  await assign(accountA, brand);
  await assign(accountB, brand);
  brandId = internalBrand(brand);
  locationId = await owner.withActor(SYSTEM, async (trx) => {
    const { id } = await trx
      .insertInto('locations')
      .values({ workspace_id: workspaceId, brand_id: brandId, name: 'Vote location' })
      .returning('id')
      .executeTakeFirstOrThrow();
    await trx
      .updateTable('social_accounts')
      .set({ location_id: id })
      .where('id', 'in', [idOf(accountA), idOf(accountB)])
      .execute();
    return id;
  });
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({ mode: 'required', required_approvals: 1, allow_self_approval: false });
  await allowReviewers(true);
});

async function setFlags(flags: Flags): Promise<void> {
  if (flags.self !== undefined) await setPolicy({ allow_self_approval: flags.self });
  if (flags.reviewers !== undefined) await allowReviewers(flags.reviewers);
}

async function updateLink(linkId: string, set: Record<string, unknown>): Promise<void> {
  await owner.withActor(SYSTEM, (trx) =>
    trx.updateTable('review_links').set(set).where('id', '=', linkId).execute(),
  );
}

function restrict(creator: Member, scopes: readonly Record<string, string>[]): Promise<void> {
  return owner.withActor(SYSTEM, async (trx) => {
    await trx
      .updateTable('memberships')
      .set({ resource_scope: 'restricted' })
      .where('user_id', '=', creator.id)
      .execute();
    await trx
      .insertInto('access_scopes')
      .values(scopes.map((scope) => ({ workspace_id: workspaceId, user_id: creator.id, ...scope })))
      .execute();
  });
}

const CASES: readonly Case[] = [
  { name: 'a live link of a creator who may approve', expected: true },
  {
    name: 'a revoked link',
    expected: false,
    change: async ({ linkId }) => {
      await owner.withActor({ kind: 'user', id: ownerId }, (trx) =>
        trx
          .updateTable('review_links')
          .set({ revoked_at: new Date(), revoked_by: ownerId })
          .where('id', '=', linkId)
          .execute(),
      );
    },
  },
  {
    name: 'an expired link, which keeps its approvals',
    expected: true,
    change: ({ linkId }) => updateLink(linkId, { expires_at: new Date(Date.now() - 1000) }),
  },
  {
    name: 'a link that cannot decide any more',
    expected: false,
    change: ({ linkId }) => updateLink(linkId, { can_decide: false }),
  },
  {
    name: 'an invitee who became a member',
    expected: false,
    change: async ({ label }) => {
      await addMember(label, false);
    },
  },
  {
    name: 'a creator who lost can_approve',
    expected: false,
    change: ({ creator }) =>
      owner.withActor(SYSTEM, async (trx) => {
        await trx
          .updateTable('memberships')
          .set({ can_approve: false })
          .where('user_id', '=', creator.id)
          .execute();
      }),
  },
  {
    name: 'a restricted creator out of reach of one destination',
    expected: false,
    change: ({ creator }) => restrict(creator, [{ social_account_id: idOf(accountA) }]),
  },
  {
    name: 'a restricted creator reaching both by channel',
    expected: true,
    change: ({ creator }) =>
      restrict(creator, [
        { social_account_id: idOf(accountA) },
        { social_account_id: idOf(accountB) },
      ]),
  },
  {
    name: 'a restricted creator reaching both by brand',
    expected: true,
    change: ({ creator }) => restrict(creator, [{ brand_id: brandId }]),
  },
  {
    name: 'a restricted creator reaching both by location',
    expected: true,
    change: ({ creator }) => restrict(creator, [{ location_id: locationId }]),
  },
  { name: 'reviewer links off in the live policy', expected: false, live: { reviewers: false } },
  {
    name: 'reviewer links off in the request snapshot',
    expected: false,
    atRequest: { reviewers: false },
    live: { reviewers: true },
  },
  {
    name: 'a creator who is the requester, self-approval off',
    expected: false,
    creator: 'requester',
  },
  {
    name: 'a creator who is the requester, self-approval on',
    expected: true,
    creator: 'requester',
    atRequest: { self: true },
  },
];

async function castVote(linkId: string, requestId: string, email: string): Promise<void> {
  await db.withTenant(workspaceId, { kind: 'reviewer', id: linkId }, (trx) =>
    trx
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
      .execute(),
  );
}

async function arrange(c: Case): Promise<{ arranged: Arranged; requestId: string }> {
  counter += 1;
  const label = `vote-invitee-${counter}`;
  const email = `${label}@example.test`;
  await setFlags({ self: false, reviewers: true, ...c.atRequest });
  const creator =
    c.creator === 'requester'
      ? { id: ownerId, auth: ownerAuth }
      : await addMember(`vote-maker-${counter}`, true);
  const post = await requested(
    await create(ownerAuth, {
      items: [{ doc: doc(c.name) }],
      destinations: [accountA, accountB].map((accountId) => ({ accountId, publishType: 'post' })),
    }),
  );
  const request = await openRequestOf(post);
  const requestId = decodePublicId('approvalRequest', request.id) ?? '';
  const link = await makeLink(creator.auth, [post.id], { inviteeEmail: email });
  const linkId = linkIdOf(link);
  await castVote(linkId, requestId, email);
  await setFlags({ ...c.atRequest, ...c.live });
  return { arranged: { linkId, creator, email, label }, requestId };
}

async function measured(c: Case): Promise<{ ts: boolean; sql: boolean }> {
  const { arranged, requestId } = await arrange(c);
  await c.change?.(arranged);
  return await db.withTenant(workspaceId, { kind: 'user', id: ownerId }, async (trx) => {
    const ts = await reviewerVoteCounts(
      trx,
      { workspaceId, linkId: arranged.linkId, requestId },
      Temporal.Now.instant(),
    );
    const { rows } = await sql<{
      n: number;
    }>`select approval_qualifying_votes(${workspaceId}, ${requestId}) as n`.execute(trx);
    return { ts, sql: rows[0]?.n === 1 };
  });
}

describe('the server and the database agree on whether a reviewer approval counts', () => {
  it.each(CASES)('$name', async (c) => {
    expect(await measured(c)).toEqual({ ts: c.expected, sql: c.expected });
  });
});
