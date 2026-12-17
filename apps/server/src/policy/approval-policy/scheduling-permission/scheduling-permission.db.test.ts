import { randomUUID } from 'node:crypto';
import { CONTENT_HASH_V, type ContentHashInput, contentHash } from '@kronaut/compose';
import { decodePublicId, type GrantPrincipal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { sql } from 'kysely';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PostDto } from '../../../flow/posts/read/dto.ts';
import {
  accountA,
  create,
  db,
  doc,
  draft,
  insertGrant,
  internal,
  owner,
  ownerAuth,
  ownerId,
  requested,
  SYSTEM,
  startPosts,
  stopPosts,
  TZ,
  workspaceId,
} from '../../../flow/posts/testing.ts';
import {
  addMember,
  decided,
  type Member,
  openRequestOf,
  setPolicy,
} from '../../../steps/approvals/testing.ts';
import { schedulerPrincipal } from '../../../steps/publish/principal.ts';
import { checkClaimAccess, checkClaimContent } from './claim.ts';
import type { SchedulingActor, SchedulingScope } from './decide.ts';
import { checkAfterFreeze, checkBeforeFreeze, type Standing } from './scheduling.ts';

let test: TestDatabase;
let approver: Member;

beforeAll(async () => {
  test = await startTestDatabase();
  await startPosts(test);
  approver = await addMember('approver', true);
});

afterAll(async () => {
  await stopPosts();
  await test?.stop();
});

beforeEach(async () => {
  await setPolicy({ mode: 'required', reschedule_tolerance_min: 30 });
});

const NOW = Temporal.Now.instant();
const OTHER_HASH = Buffer.alloc(32, 9);

function tenant<T>(fn: (trx: TenantDb) => Promise<T>): Promise<T> {
  return db.withTenant(workspaceId, { kind: 'user', id: ownerId }, fn);
}

async function ownerActor(trx: TenantDb): Promise<SchedulingActor> {
  const bound = await schedulerPrincipal(trx, workspaceId, { userId: ownerId, grantId: null }, NOW);
  if (bound === null) throw new Error('the owner is a member');
  return { ...bound, now: NOW };
}

function keyActor(restricted = false): SchedulingActor {
  const principal: GrantPrincipal = {
    kind: 'grant',
    grantId: randomUUID(),
    workspaceId,
    sponsorUserId: ownerId,
    sponsorRole: 'owner',
    scopes: ['posts:schedule'],
    restricted,
  };
  const accessScope = { brandIds: [], locationIds: [], socialAccountIds: [] };
  return { principal, now: NOW, ...(restricted ? { accessScope } : {}) };
}

function destinationId(publicId: string): string {
  const id = decodePublicId('destination', publicId);
  if (id === null) throw new Error(`not a destination id: ${publicId}`);
  return id;
}

function scopeOf(post: PostDto): SchedulingScope {
  const socialAccountId = decodePublicId('socialAccount', accountA) ?? '';
  return { workspaceId, postId: internal(post.id), units: [{ socialAccountId }] };
}

async function approvedPost(schedule?: { scheduleLocal: string; scheduleTz: string }) {
  const post = await requested(
    await create(ownerAuth, draft()),
    schedule === undefined ? {} : { schedule },
  );
  await decided(await openRequestOf(post), 'approve', approver.auth);
  const row = await tenant((trx) =>
    trx
      .selectFrom('approval_request_destinations')
      .select(['request_id', 'destination_id', 'content_hash'])
      .where('workspace_id', '=', workspaceId)
      .where(
        'destination_id',
        'in',
        post.destinations.map((d) => destinationId(d.id)),
      )
      .executeTakeFirstOrThrow(),
  );
  return { post, ...row };
}

async function before(actor: SchedulingActor, post: PostDto): Promise<Standing> {
  const standing = await tenant((trx) => checkBeforeFreeze(trx, actor, scopeOf(post)));
  if (standing.kind === 'denied') throw new Error(`denied: ${standing.code}`);
  return standing;
}

describe('checkBeforeFreeze', () => {
  it('allows a person under an exempt policy', async () => {
    await setPolicy({ mode: 'none' });
    const post = await create(ownerAuth, draft());
    const standing = await tenant(async (trx) =>
      checkBeforeFreeze(trx, await ownerActor(trx), scopeOf(post)),
    );
    expect(standing).toMatchObject({ kind: 'allowed', policy: 'exempt' });
  });

  it('asks a person for an approval under a required policy', async () => {
    const post = await create(ownerAuth, draft());
    const standing = await tenant(async (trx) =>
      checkBeforeFreeze(trx, await ownerActor(trx), scopeOf(post)),
    );
    expect(standing).toMatchObject({ kind: 'needs_approval', policy: 'missing' });
  });

  it('never treats an exempt policy as exempt for an API key', async () => {
    await setPolicy({ mode: 'none' });
    const post = await create(ownerAuth, draft());
    expect(await before(keyActor(), post)).toMatchObject({
      kind: 'needs_approval',
      policy: 'exempt',
    });
  });

  it('denies a key outside its channels', async () => {
    const post = await create(ownerAuth, draft());
    const standing = await tenant((trx) => checkBeforeFreeze(trx, keyActor(true), scopeOf(post)));
    expect(standing).toEqual({ kind: 'denied', code: 'out_of_scope' });
  });
});

describe('checkAfterFreeze', () => {
  async function after(
    standing: Standing,
    approved: Awaited<ReturnType<typeof approvedPost>>,
    frozen: { contentHash?: Buffer; agentAuthored?: boolean; local?: string } = {},
  ) {
    const id = approved.destination_id;
    const local = Temporal.PlainDateTime.from(frozen.local ?? '2030-01-01T09:00');
    return await tenant((trx) =>
      checkAfterFreeze(trx, {
        before: standing,
        targets: [
          {
            id,
            accountId: decodePublicId('socialAccount', accountA) ?? '',
            kept: null,
            needsConsent: false,
          },
        ],
        frozen: [
          {
            id,
            proof: { hash: frozen.contentHash ?? approved.content_hash, v: CONTENT_HASH_V },
            agentAuthored: frozen.agentAuthored ?? false,
          },
        ],
        schedules: new Map([[id, { local, tz: TZ, at: local.toZonedDateTime(TZ).toInstant() }]]),
        standingAllowed: false,
      }),
    );
  }

  it('allows approved content and returns its binding', async () => {
    const approved = await approvedPost();
    const verdict = await after(await before(keyActor(), approved.post), approved);
    expect(verdict).toMatchObject({ kind: 'allowed', approval: 'approved' });
    if (verdict.kind !== 'allowed') return;
    expect(verdict.bindings.get(approved.destination_id)).toMatchObject({
      requestId: approved.request_id,
      slot: null,
    });
  });

  it('falls back to the policy when the content changed since the approval', async () => {
    const approved = await approvedPost();
    const standing = await tenant(async (trx) =>
      checkBeforeFreeze(trx, await ownerActor(trx), scopeOf(approved.post)),
    );
    if (standing.kind === 'denied') throw new Error('the owner may schedule');
    expect(await after(standing, approved, { contentHash: OTHER_HASH })).toEqual({
      kind: 'needs_approval',
      reason: 'policy',
    });
  });

  it('asks for an approval of agent-written content under an exempt policy', async () => {
    await setPolicy({ mode: 'none' });
    const post = await create(
      await insertGrant({ scopes: ['posts:read', 'posts:draft'] }),
      draft(),
    );
    const standing = await tenant(async (trx) =>
      checkBeforeFreeze(trx, await ownerActor(trx), scopeOf(post)),
    );
    if (standing.kind === 'denied') throw new Error('the owner may schedule');
    const id = destinationId(post.destinations[0]?.id ?? '');
    const verdict = await tenant((trx) =>
      checkAfterFreeze(trx, {
        before: standing,
        targets: [
          {
            id,
            accountId: decodePublicId('socialAccount', accountA) ?? '',
            kept: null,
            needsConsent: false,
          },
        ],
        frozen: [{ id, proof: { hash: OTHER_HASH, v: CONTENT_HASH_V }, agentAuthored: true }],
        schedules: new Map(),
        standingAllowed: false,
      }),
    );
    expect(verdict).toEqual({ kind: 'needs_approval', reason: 'agent_content' });
  });

  it('refuses a time outside the approved slot', async () => {
    const shown = '2030-01-01T09:00';
    const approved = await approvedPost({ scheduleLocal: shown, scheduleTz: TZ });
    const standing = await before(keyActor(), approved.post);
    expect(await after(standing, approved, { local: '2030-01-01T09:31' })).toEqual({
      kind: 'outside_approved_schedule',
    });
    expect(await after(standing, approved, { local: '2030-01-01T09:30' })).toMatchObject({
      kind: 'allowed',
      approval: 'approved',
    });
  });

  it('drops the slot unbound under an exempt policy', async () => {
    const shown = '2030-01-01T09:00';
    const approved = await approvedPost({ scheduleLocal: shown, scheduleTz: TZ });
    await setPolicy({ mode: 'none' });
    const standing = await tenant(async (trx) =>
      checkBeforeFreeze(trx, await ownerActor(trx), scopeOf(approved.post)),
    );
    if (standing.kind === 'denied') throw new Error('the owner may schedule');
    const verdict = await after(standing, approved, { local: '2030-01-02T09:00' });
    expect(verdict).toMatchObject({ kind: 'allowed', approval: 'exempt' });
    if (verdict.kind === 'allowed') expect(verdict.bindings.size).toBe(0);
  });
});

describe('claim checks', () => {
  const account = (post: PostDto) => ({
    id: scopeOf(post).units[0]?.socialAccountId ?? '',
    brandId: null,
    locationId: null,
  });

  async function access(post: PostDto, approvalRequestId: string | null, lost = false) {
    return await tenant(async (trx) => {
      const actor = await ownerActor(trx);
      return checkClaimAccess(trx, {
        workspaceId,
        postId: internal(post.id),
        bound: lost ? null : { principal: actor.principal, accessScope: actor.accessScope },
        approvalRequestId,
        standing: null,
        account: account(post),
        now: NOW,
      });
    });
  }

  it('allows an approved request and denies a lost scheduler or a missing approval', async () => {
    const approved = await approvedPost();
    expect(await access(approved.post, approved.request_id)).toEqual({ kind: 'allowed' });
    expect(await access(approved.post, approved.request_id, true)).toEqual({
      kind: 'policy_denied',
    });
    expect(await access(approved.post, null)).toEqual({ kind: 'policy_denied' });
  });

  it('voids content that differs from what the request was shown', async () => {
    const approved = await approvedPost();
    const input: ContentHashInput = {
      provider: 'fake',
      account: account(approved.post).id,
      publishType: 'post',
      deliveryMode: 'auto',
      language: null,
      items: [{ role: 'main', doc: doc('Iný obsah'), docSchemaV: 1, media: [] }],
      settings: {},
    };
    const content = (approvalRequestId: string | null) =>
      tenant((trx) =>
        checkClaimContent(trx, {
          workspaceId,
          destinationId: approved.destination_id,
          approvalRequestId,
          prove: async () => ({ hash: Buffer.from(await contentHash(input)), v: CONTENT_HASH_V }),
        }),
      );
    expect(await content(null)).toEqual({ kind: 'allowed' });
    expect(await content(approved.request_id)).toEqual({ kind: 'approval_voided' });
    expect(await content(randomUUID())).toEqual({ kind: 'approval_voided' });
    await owner.withActor(SYSTEM, async (trx) => {
      await sql`set local session_replication_role = replica`.execute(trx);
      await trx
        .updateTable('approval_request_destinations')
        .set({ content_hash: Buffer.from(await contentHash(input)) })
        .where('request_id', '=', approved.request_id)
        .execute();
    });
    expect(await content(approved.request_id)).toEqual({ kind: 'allowed' });
  });
});
