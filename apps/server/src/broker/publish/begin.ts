import type { ItemAnchor, ItemRole, PublishItem } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { inWorkspace } from '../../broker-steps/network/deps.ts';
import {
  openAccountCall,
  type ProviderCall,
} from '../../infrastructure/credentials/provider-call.ts';
import { standingOf } from '../../records/sends/standing.ts';
import { withoutRefusedCover } from '../../records/video-covers/limits.ts';
import { anchorOf } from '../../steps/publish/chain.ts';
import { type Content, readContent } from './content.ts';
import type { PublishRunDeps } from './deps.ts';
import { channelState, fenceRefusal, type LockedPart, lockDestination, lockParts } from './lock.ts';
import { type Preparing, prepareParts, prepareResend, unprepared } from './prepare.ts';
import { renderedTexts } from './render.ts';
import { NOT_SENT_YET } from './write-ahead.ts';

export type RunInput = BrokerInput<'publish.run'>;
export type RunAnswer = BrokerAnswer<'publish.run'>;

export interface PartRef {
  readonly workspaceId: string;
  readonly destinationId: string;
  readonly position: number;
  readonly runId: string;
}

export interface SentBefore {
  readonly position: number;
  readonly role: ItemRole;
  readonly remoteId: string;
  readonly anchor?: ItemAnchor;
}

export interface Begun {
  readonly kind: 'begun';
  readonly part: PartRef;
  // The send a person confirmed to repeat, or null for a part that this schedule may still send.
  readonly resends: string | null;
  // An earlier send of this schedule was refused without a proof that it isn't live.
  readonly inDoubt: boolean;
  readonly attemptId: string;
  readonly attemptNo: number;
  readonly content: Content;
  readonly item: PublishItem;
  readonly chain: readonly SentBefore[];
  readonly state: unknown;
  readonly accountId: string;
  readonly providerAppId: string;
  readonly call: ProviderCall;
}

export type BeginResult =
  | Begun
  | { readonly kind: 'answer'; readonly answer: RunAnswer }
  | { readonly kind: 'links_first' };

const answer = (value: RunAnswer): BeginResult => ({ kind: 'answer', answer: value });
const invalid = (code: string) => answer({ kind: 'invalid', code });
const refused = (reason: Extract<RunAnswer, { kind: 'refused' }>['reason']) =>
  answer({ kind: 'refused', reason });

function selectAttempt(trx: TenantDb, input: RunInput) {
  return trx
    .selectFrom('publish_attempts')
    .select('attempt_no')
    .where('workspace_id', '=', input.workspaceId)
    .where('id', '=', input.attemptId)
    .where('destination_id', '=', input.destinationId)
    .where('kind', '=', 'publish')
    .where('finished_at', 'is', null)
    .executeTakeFirst();
}

function selectAccount(trx: TenantDb, workspaceId: string, accountId: string) {
  return trx
    .selectFrom('social_accounts')
    .select(['id', 'provider', 'provider_app_id', 'provider_account_id', 'handle', 'capabilities'])
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', accountId)
    .executeTakeFirst();
}

export function sentBefore(parts: readonly LockedPart[], position: number): SentBefore[] {
  return parts.flatMap((part) => {
    if (part.position >= position || part.state !== 'confirmed' || part.remote_id === null) {
      return [];
    }
    const anchor = anchorOf(part.anchor);
    return {
      position: part.position,
      role: part.role as ItemRole,
      remoteId: part.remote_id,
      ...(anchor === undefined ? {} : { anchor }),
    };
  });
}

// A part follows the nearest one before it that the network takes, and only once that one is live.
function followsLivePart(content: Content, parts: readonly LockedPart[], position: number) {
  const before = content.items.filter((item) => item.position < position).at(-1);
  if (before === undefined) return position === 0;
  return parts.some((part) => part.position === before.position && part.state === 'confirmed');
}

async function markRunning(trx: TenantDb, part: PartRef): Promise<LockedPart> {
  await trx
    .updateTable('destination_sends')
    .set({ run_id: part.runId })
    .where('workspace_id', '=', part.workspaceId)
    .where('destination_id', '=', part.destinationId)
    .where('position', '=', part.position)
    .where(NOT_SENT_YET)
    .execute();
  const row = (await lockParts(trx, part)).find((one) => one.position === part.position);
  if (row?.run_id !== part.runId) throw new Error('a part to send has no record');
  return row;
}

async function prepared(
  trx: TenantDb,
  preparing: Preparing,
  { item, part, capabilities }: { item: PublishItem; part: PartRef; capabilities: unknown },
) {
  const { content, dest, parts, key } = preparing;
  const texts = await renderedTexts(
    trx,
    { workspaceId: key.workspaceId, id: key.destinationId },
    {
      resolved: content.resolved,
      entry: content.entry,
      publishType: dest.publish_type,
      capabilities,
    },
  );
  await prepareParts(trx, preparing, texts);
  const record = parts.find((one) => one.position === item.position);
  if (standingOf(record, dest) === 'resend') {
    const text = texts.get(item.position) ?? item.text;
    const kept = await prepareResend(trx, preparing, { item, text, runId: part.runId });
    return { resends: dest.resend_send_id, text: kept.rendered_text, state: kept.provider_state };
  }
  const row = await markRunning(trx, part);
  return { resends: null, text: row.rendered_text ?? item.text, state: row.provider_state };
}

type Failure = Exclude<BeginResult, Begun>;

// Whether this attempt may send this part, before anything secret is opened.
async function sendable(deps: PublishRunDeps, trx: TenantDb, input: RunInput) {
  const { workspaceId, destinationId, position, attemptId } = input;
  const key = { workspaceId, destinationId };
  const dest = await lockDestination(trx, key);
  const fence = await fenceRefusal(trx, { workspaceId, attemptId }, dest);
  if (dest === undefined || fence !== null) return refused(fence ?? 'fenced');
  const attempt = await selectAttempt(trx, input);
  if (attempt === undefined) return refused('fenced');

  const content = await readContent(trx, deps.providers, key, dest);
  if (typeof content === 'string') return invalid(content);
  const item = content.items.find((one) => one.position === position);
  if (item === undefined) return invalid('snapshot_invalid');
  const account = await selectAccount(trx, workspaceId, dest.social_account_id);
  if (account?.provider !== dest.provider) return invalid('snapshot_invalid');

  const parts = await lockParts(trx, key);
  const standing = standingOf(
    parts.find((part) => part.position === position),
    dest,
  );
  if (standing === 'invalid') return invalid('snapshot_invalid');
  if (standing === 'held') return answer({ kind: 'settled' });
  if (!followsLivePart(content, parts, position)) return invalid('snapshot_invalid');
  const channel = await channelState(trx, workspaceId, account.id);
  if (channel !== 'active') return refused(channel);
  const preparing = { key, dest, content, parts };
  return {
    kind: 'sendable',
    preparing,
    item,
    account,
    standing,
    attemptNo: attempt.attempt_no,
  } as const;
}

async function beginIn(
  deps: PublishRunDeps,
  trx: TenantDb,
  input: RunInput,
  options: { readonly runId: string; readonly linksTried: boolean },
): Promise<Begun | Failure> {
  const checked = await sendable(deps, trx, input);
  if (checked.kind !== 'sendable') return checked;
  const { preparing, item, account, standing } = checked;
  const { content, key, parts } = preparing;
  const needsText = standing === 'resend' || unprepared(preparing).length > 0;
  if (needsText && !options.linksTried && content.resolved.destination.shorten === true) {
    return { kind: 'links_first' };
  }
  const { kind } = content.entry.manifest.auth;
  const call = await openAccountCall(trx, deps, {
    workspaceId: key.workspaceId,
    account,
    kind,
  });
  if (typeof call === 'string') return refused(call === 'no_app' ? 'app' : 'no_credential');
  const part = { ...key, position: item.position, runId: options.runId };
  const ready = await prepared(trx, preparing, {
    item,
    part,
    capabilities: account.capabilities,
  });
  return {
    kind: 'begun',
    part,
    resends: ready.resends,
    inDoubt: standing === 'retry',
    attemptId: input.attemptId,
    attemptNo: checked.attemptNo,
    content,
    item: { ...withoutRefusedCover(content.postType, item), text: ready.text },
    chain: sentBefore(parts, item.position),
    state: ready.state,
    accountId: account.id,
    providerAppId: account.provider_app_id,
    call,
  };
}

export function begin(
  deps: PublishRunDeps,
  input: RunInput,
  options: { readonly runId: string; readonly linksTried: boolean },
): Promise<BeginResult> {
  return inWorkspace(deps, input.workspaceId, (trx) => beginIn(deps, trx, input, options));
}
