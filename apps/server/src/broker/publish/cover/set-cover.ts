import {
  type ByKind,
  byKind,
  type CoverContext,
  type CoverOutcome,
  type ProviderError,
  type StepEffect,
} from '@kronaut/core';
import { MediaMissingError } from '@kronaut/media';
import { toProviderFailure } from '@kronaut/providers/failure';
import { sql } from 'kysely';
import type { BrokerAnswer, BrokerInput } from '../../../base/broker/actions.ts';
import { faultOf } from '../../../base/broker/provider-fault.ts';
import { canRefresh } from '../../../base/providers/expiry.ts';
import { inWorkspace, networkContext } from '../../../broker-steps/network/deps.ts';
import { ORIGINAL_COLUMNS, originalOf } from '../../../records/original-availability/original.ts';
import { type CoverWait, coverRow, lockCover } from '../../../records/video-covers/covers.ts';
import { endAfterTry, ended, type VideoCoverEnd } from '../../../records/video-covers/ends.ts';
import type { PublishRunDeps } from '../deps.ts';
import { MediaChanged, readChecked } from '../media.ts';
import { flagRefused } from '../record.ts';
import { type Renewed, renew } from '../renew.ts';
import { withTries } from '../tries.ts';
import { beginTry, type CoverTry, claimTry } from './claim.ts';

type Answer = BrokerAnswer<'publish.cover'>;

const DONE: Answer = { kind: 'done' };
// The question, the picture and its upload together.
const TRY_MS = 110_000;
const MINUTE_MS = 60_000;
const LONGEST_POLL_MS = 30 * MINUTE_MS;
const WAIT_MINUTES = [5, 10, 20, 40, 80, 160, 240, 240, 240] as const;

class TryRefused extends Error {}

type Result =
  | { readonly kind: 'set' }
  | { readonly kind: 'end'; readonly end: VideoCoverEnd }
  | {
      readonly kind: 'wait';
      readonly waitsFor: CoverWait;
      readonly doubt: boolean;
      readonly untilMs?: number;
    }
  // Nothing was sent, and the next look finds out why it may not be.
  | { readonly kind: 'refused' };

type Tried =
  | { readonly outcome: CoverOutcome; readonly begun: boolean }
  | { readonly error: unknown; readonly begun: boolean };

const NO_VIDEO = {
  failed: 'video_failed',
  rejected: 'video_rejected',
  gone: 'video_gone',
} as const;
const REFUSED = { not_allowed: 'not_allowed', picture: 'picture_refused' } as const;

const WAITS_FOR: ByKind<CoverWait> = {
  transient: () => 'network',
  rate_limited: () => 'quota',
  // Only the network's answer about the cover ends it, and that comes as an outcome.
  permanent: () => 'network',
  auth_expired: () => 'channel',
  auth_revoked: () => 'channel',
  app_config: () => 'app',
  ambiguous: () => 'unclear',
  duplicate: () => 'unclear',
};

const AFTER_RENEWAL: Readonly<Record<Renewed, CoverWait>> = {
  refreshed: 'network',
  later: 'network',
  app: 'app',
  lost: 'channel',
  rejected: 'channel',
};

async function fileKey(deps: PublishRunDeps, workspaceId: string, mediaId: string) {
  const row = await inWorkspace(deps, workspaceId, (trx) =>
    trx
      .selectFrom('media_assets')
      .select(['storage_key', ...ORIGINAL_COLUMNS])
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', mediaId)
      .executeTakeFirst(),
  );
  return row !== undefined && originalOf(row) === 'stored' ? row.storage_key : null;
}

async function readPicture(
  deps: PublishRunDeps,
  { key, input }: CoverTry,
  signal: AbortSignal,
): Promise<Uint8Array> {
  const { cover } = input;
  const file = await fileKey(deps, key.workspaceId, cover.id);
  if (file === null) throw new MediaChanged();
  const leave = await deps.files.room.take(cover.bytes, signal);
  try {
    return await readChecked(deps.files.store, file, cover);
  } finally {
    leave();
  }
}

async function callNetwork(
  deps: PublishRunDeps,
  attempt: CoverTry,
  gone: AbortSignal,
): Promise<Tried> {
  const { entry, input } = attempt;
  const { setCover } = entry.runtime;
  if (setCover === undefined) throw new Error('the network sets no cover');
  const stop = new AbortController();
  // Once the picture is on its way the try goes on without its caller, so that the answer is recorded.
  const onGone = () => stop.abort(gone.reason);
  gone.addEventListener('abort', onGone, { once: true });
  if (gone.aborted) onGone();
  let begun = false;
  const base = networkContext(deps, entry, stop.signal, TRY_MS);
  const ctx: CoverContext = {
    ...base,
    picture: () => readPicture(deps, attempt, base.signal),
    async begin() {
      base.signal.throwIfAborted();
      gone.removeEventListener('abort', onGone);
      if (!(await beginTry(deps, attempt))) throw new TryRefused();
      begun = true;
    },
  };
  try {
    return { outcome: await setCover(ctx, input), begun };
  } catch (error) {
    return { error, begun };
  } finally {
    gone.removeEventListener('abort', onGone);
  }
}

function ofOutcome(outcome: CoverOutcome, doubt: boolean): Result {
  switch (outcome.kind) {
    case 'set':
      return { kind: 'set' };
    case 'processing':
      return { kind: 'wait', waitsFor: 'processing', doubt };
    case 'no_video':
      return { kind: 'end', end: NO_VIDEO[outcome.why] };
    case 'refused':
      return { kind: 'end', end: REFUSED[outcome.why] };
  }
}

function ofError(error: ProviderError, doubt: boolean): Result {
  const waitsFor = byKind(error, WAITS_FOR);
  return {
    kind: 'wait',
    waitsFor,
    // A clear refusal says that this try didn't set it, and nothing about the ones before.
    doubt: doubt || waitsFor === 'unclear',
    ...(error.kind === 'rate_limited' ? { untilMs: error.resetAt.epochMilliseconds } : {}),
  };
}

async function resultOf(deps: PublishRunDeps, attempt: CoverTry, tried: Tried): Promise<Result> {
  if ('outcome' in tried) return ofOutcome(tried.outcome, attempt.doubt);
  const { error, begun } = tried;
  if (error instanceof TryRefused) return { kind: 'refused' };
  if (error instanceof MediaChanged || error instanceof MediaMissingError) {
    return { kind: 'end', end: 'file_changed' };
  }
  const effect: StepEffect = begun ? 'public' : 'none';
  const failure = toProviderFailure(error, effect).error;
  const { kind, code = kind } = faultOf(failure);
  const { destinationId } = attempt.key;
  deps.logger.info({ destinationId, code }, 'the cover of a live video was not set');
  await inWorkspace(deps, attempt.key.workspaceId, (trx) =>
    flagRefused(trx, attempt.flags, failure),
  );
  return ofError(failure, attempt.doubt);
}

// Asking whether the video is ready costs little, so that waits in step with how long it has been live. A sent picture uses
// up a quota that all workspaces share.
function waitMs(deps: PublishRunDeps, attempt: CoverTry, begun: boolean, untilMs = 0): number {
  const now = deps.now().epochMilliseconds;
  const age = now - attempt.input.liveSince.epochMilliseconds;
  const poll = Math.min(Math.max(age / 4, MINUTE_MS), LONGEST_POLL_MS);
  const send = (WAIT_MINUTES[attempt.tries] ?? 0) * MINUTE_MS;
  return Math.max(begun ? send : poll, untilMs - now);
}

async function saveResult(
  deps: PublishRunDeps,
  attempt: CoverTry,
  result: Result,
  begun: boolean,
): Promise<void> {
  const { key, tryId } = attempt;
  await inWorkspace(deps, key.workspaceId, async (trx) => {
    const cover = await lockCover(trx, key);
    if (cover?.try_id !== tryId || cover.state !== 'waiting') return;
    const free = { try_id: null, try_at: null, ends_as: null };
    const row = coverRow(trx, key);
    if (result.kind === 'set') {
      const settled_at = sql<Date>`now()`;
      await row.set({ ...free, state: 'set', waits_for: null, doubt: false, settled_at }).execute();
      return;
    }
    const doubt = result.kind === 'wait' ? result.doubt : attempt.doubt;
    const end = endAfterTry(cover.ends_as, result.kind === 'end' ? result.end : null);
    if (end !== null) {
      await row.set({ ...ended(end, doubt), doubt }).execute();
      return;
    }
    if (result.kind !== 'wait') {
      await row.set(free).execute();
      return;
    }
    const seconds = waitMs(deps, attempt, begun, result.untilMs) / 1000;
    const next_at = sql<Date>`now() + make_interval(secs => ${seconds})`;
    await row.set({ ...free, waits_for: result.waitsFor, doubt, next_at }).execute();
  });
}

const isExpired = (tried: Tried): boolean =>
  'error' in tried && toProviderFailure(tried.error, 'none').error.kind === 'auth_expired';

async function tryOnce(
  deps: PublishRunDeps,
  input: BrokerInput<'publish.cover'>,
  signal: AbortSignal,
  renewed: boolean,
): Promise<void> {
  const attempt = await claimTry(deps, input);
  if (attempt === null) return;
  const tried = await callNetwork(deps, attempt, signal);
  if (isExpired(tried) && !renewed && canRefresh(attempt.entry)) {
    const answer = await renew(deps, attempt.flags);
    const again = answer === 'refreshed' && !tried.begun;
    const wait = { kind: 'wait', waitsFor: AFTER_RENEWAL[answer], doubt: attempt.doubt } as const;
    const result: Result = again ? { kind: 'refused' } : wait;
    await withTries(() => saveResult(deps, attempt, result, tried.begun));
    if (again) await tryOnce(deps, input, signal, true);
    return;
  }
  const result = await resultOf(deps, attempt, tried);
  await withTries(() => saveResult(deps, attempt, result, tried.begun));
}

// The row says everything, so there is nothing to answer. After it, or without an answer, the app reads the row.
export async function setCoverOnce(
  deps: PublishRunDeps,
  input: BrokerInput<'publish.cover'>,
  signal: AbortSignal,
): Promise<Answer> {
  await tryOnce(deps, input, AbortSignal.any([signal, deps.stopping]), false);
  return DONE;
}
