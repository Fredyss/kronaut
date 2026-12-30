import { randomUUID } from 'node:crypto';
import type {
  ItemRole,
  PostTypeSpec,
  PublishContext,
  PublishInput,
  PublishOutcome,
  VerifyMode,
  VerifyOutcome,
} from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { toProviderFailure } from '@kronaut/providers/failure';
import { sql } from 'kysely';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { faultOf } from '../../base/broker/provider-fault.ts';
import { holdLinks } from '../../base/broker/secrets.ts';
import type { ProviderEntry } from '../../base/providers/providers.ts';
import { inWorkspace, networkContext } from '../../broker-steps/network/deps.ts';
import { openAccountCall } from '../../infrastructure/credentials/provider-call.ts';
import { sameChannel, sameContent } from '../../records/sends/standing.ts';
import { jsonb, stepsFor } from '../../steps/publish/chain.ts';
import { sentBefore } from './begin.ts';
import { StepRefused } from './context.ts';
import { coverBorn } from './cover/born.ts';
import type { PublishRunDeps } from './deps.ts';
import { channelState, type LockedPart, lockDestination, lockParts } from './lock.ts';
import { confirmed } from './record.ts';
import { withTries } from './tries.ts';
import { partRow } from './write-ahead.ts';

type Input = BrokerInput<'publish.check'>;
type Answer = BrokerAnswer<'publish.check'>;
type Asked = VerifyOutcome | PublishOutcome;

interface Question {
  readonly sendId: string;
  readonly entry: ProviderEntry;
  readonly postType: PostTypeSpec;
  readonly role: ItemRole;
  readonly network: PublishInput<unknown, unknown>;
}

// Only where a network finds a post by its id does "not there" mean that it was never made.
const FINDS_BY_ID: ReadonlySet<VerifyMode> = new Set([
  'idempotency_key',
  'deterministic_id',
  'status_by_ref',
]);

const SETTLED: Answer = { kind: 'settled' };
const unclear = (code: string): Answer => ({ kind: 'unclear', code });

function selectAccount(trx: TenantDb, workspaceId: string, accountId: string) {
  return trx
    .selectFrom('social_accounts')
    .select(['id', 'provider_app_id', 'provider_account_id', 'handle'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .executeTakeFirstOrThrow();
}

async function lastAttemptNo(trx: TenantDb, workspaceId: string, attemptId: string | null) {
  if (attemptId === null) return 1;
  const row = await trx
    .selectFrom('publish_attempts')
    .select('attempt_no')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', attemptId)
    .executeTakeFirst();
  return row?.attempt_no ?? 1;
}

// Built from the record alone: the destination may say something else by now.
async function networkInput(
  deps: PublishRunDeps,
  trx: TenantDb,
  input: Input,
  { entry, part, parts }: { entry: ProviderEntry; part: LockedPart; parts: readonly LockedPart[] },
): Promise<PublishInput<unknown, unknown> | string> {
  const { workspaceId, destinationId, position } = input;
  const settings = entry.manifest.settings.safeParse(part.settings);
  if (part.rendered_text === null || part.media === null || !settings.success) {
    return 'record_incomplete';
  }
  const channel = await channelState(trx, workspaceId, part.social_account_id);
  if (channel !== 'active') return `${channel}_inactive`;
  const account = await selectAccount(trx, workspaceId, part.social_account_id);
  const { kind } = entry.manifest.auth;
  const call = await openAccountCall(trx, deps, { workspaceId, account, kind });
  if (typeof call === 'string') return 'credential_missing';
  const chain = sentBefore(parts, position);
  return {
    ...call.input((value) => entry.runtime.parseCredentials(value)),
    destinationId,
    attemptNo: await lastAttemptNo(trx, workspaceId, part.attempt_id),
    postType: part.publish_type,
    settings: settings.data,
    items: [
      {
        position,
        role: part.role as ItemRole,
        text: part.rendered_text,
        media: part.media,
      },
    ],
    ...(chain.length === 0 ? {} : { chain }),
    state: part.provider_state as PublishInput<unknown, unknown>['state'],
  };
}

async function question(
  deps: PublishRunDeps,
  trx: TenantDb,
  input: Input,
): Promise<Question | Answer> {
  const dest = await lockDestination(trx, input);
  if (dest === undefined) return SETTLED;
  const parts = await lockParts(trx, input);
  // Asked again under the locks: a run that has opened its send by now may not have reached the network.
  if (deps.alive.has(input.destinationId)) return { kind: 'later' };
  const part = parts.find((one) => one.position === input.position);
  if (part?.state !== 'open' || part.send_id === null) return SETTLED;
  if (!sameChannel(part, dest)) return { kind: 'other_channel' };
  const entry = deps.providers.get(part.provider);
  if (entry === undefined) return unclear('provider_unavailable');
  const postType = entry.manifest.postTypes.find((spec) => spec.id === part.publish_type);
  if (postType === undefined) return unclear('unknown_post_type');
  if (!input.poll && entry.manifest.verify.mode === 'none') return unclear('verify_unsupported');
  const network = await networkInput(deps, trx, input, { entry, part, parts });
  if (typeof network === 'string') return unclear(network);
  return { sendId: part.send_id, entry, postType, role: part.role as ItemRole, network };
}

function openPart(trx: TenantDb, input: Input, sendId: string) {
  return partRow(trx, input).where('state', '=', 'open').where('send_id', '=', sendId);
}

function checkContext(
  deps: PublishRunDeps,
  input: Input,
  asked: Question,
  signal: AbortSignal,
): PublishContext {
  const steps = stepsFor(asked.postType, asked.role);
  const noMedia = () => Promise.reject(new Error('a check uses no media'));
  holdLinks(asked.network.state);
  return {
    ...networkContext(deps, asked.entry, signal),
    media: { signedUrl: noMedia, read: noMedia },
    async step(stepId) {
      const spec = steps.find((step) => step.id === stepId);
      if (spec === undefined) throw new Error(`unknown step ${stepId}`);
      if (spec.effect === 'public') throw new StepRefused('a check starts no public step');
    },
    async checkpoint(state) {
      holdLinks(state);
      await inWorkspace(deps, input.workspaceId, (trx) =>
        openPart(trx, input, asked.sendId)
          .set({ provider_state: jsonb(state) })
          .execute(),
      );
    },
  };
}

async function ask(
  deps: PublishRunDeps,
  input: Input,
  asked: Question,
  signal: AbortSignal,
): Promise<Asked | Answer> {
  const { runtime } = asked.entry;
  const ctx = checkContext(deps, input, asked, signal);
  try {
    if (input.poll && runtime.poll !== undefined) return await runtime.poll(ctx, asked.network);
    if (runtime.verify === undefined) return unclear('verify_unsupported');
    return await runtime.verify(ctx, asked.network);
  } catch (err) {
    const { kind, code = kind, message } = faultOf(toProviderFailure(err, 'none').error);
    return { kind: 'unclear', code, ...(message === undefined ? {} : { message }) };
  }
}

async function saveAbsent(trx: TenantDb, input: Input, part: LockedPart): Promise<void> {
  const settled_at = sql<Date>`now()`;
  const row = openPart(trx, input, part.send_id as string);
  // The send before this one may be live whatever became of the last, so only a person sends it once more.
  if (part.resent) {
    const refusal = jsonb({ kind: 'absent' });
    await row.set({ send_id: randomUUID(), refusal, settled_at }).execute();
    return;
  }
  const refusal = sql<never>`refusal - 'unproven'`;
  await row.set({ state: 'ready', basis: 'absent', refusal, settled_at }).execute();
}

function settle(
  deps: PublishRunDeps,
  input: Input,
  asked: Question,
  result: Extract<Asked, { kind: 'found' | 'published' | 'absent' }>,
): Promise<Answer> {
  return inWorkspace(deps, input.workspaceId, async (trx) => {
    const dest = await lockDestination(trx, input);
    const parts = await lockParts(trx, input);
    if (deps.alive.has(input.destinationId)) return { kind: 'later' };
    const part = parts.find((one) => one.position === input.position);
    if (dest === undefined || part?.state !== 'open' || part.send_id !== asked.sendId) {
      return SETTLED;
    }
    if (result.kind === 'absent') {
      await saveAbsent(trx, input, part);
      return SETTLED;
    }
    if (!sameChannel(part, dest)) return { kind: 'other_channel' };
    if (!sameContent(part, dest)) return { kind: 'other_content' };
    await openPart(trx, input, asked.sendId).set(confirmed(result)).execute();
    await coverBorn(trx, input, asked.postType);
    return SETTLED;
  });
}

export async function checkSend(
  deps: PublishRunDeps,
  input: Input,
  signal: AbortSignal,
): Promise<Answer> {
  if (deps.alive.has(input.destinationId)) return { kind: 'later' };
  const asked = await inWorkspace(deps, input.workspaceId, (trx) => question(deps, trx, input));
  if ('kind' in asked) return asked;
  const result = await ask(deps, input, asked, signal);
  switch (result.kind) {
    case 'pending':
      return { kind: 'pending', pollAfterMs: 'pollAfterMs' in result ? result.pollAfterMs : 0 };
    case 'absent':
      if (input.poll || !FINDS_BY_ID.has(asked.entry.manifest.verify.mode)) {
        return unclear('absent_unproven');
      }
      return await withTries(() => settle(deps, input, asked, result));
    case 'found':
    case 'published':
      return await withTries(() => settle(deps, input, asked, result));
    case 'inconclusive':
      return { kind: 'unclear' };
    default:
      return result;
  }
}
