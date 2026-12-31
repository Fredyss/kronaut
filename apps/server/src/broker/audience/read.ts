import {
  type AudienceRead,
  audienceKeepHours,
  type ByKind,
  byKind,
  type ProviderError,
} from '@kronaut/core';
import { toProviderFailure } from '@kronaut/providers/failure';
import { Temporal } from 'temporal-polyfill';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { withoutSecrets } from '../../base/broker/secrets.ts';
import { inWorkspace, networkContext } from '../../broker-steps/network/deps.ts';
import { READ_MS, type Source, sourceOf } from '../../broker-steps/network/source.ts';
import { flagAccount, flagApp } from '../../broker-steps/refresh/incidents.ts';
import { type RefreshDeps, renew } from '../../broker-steps/refresh/refresh.ts';
import { empty } from '../../records/audience/empty.ts';
import { record } from '../../records/audience/record.ts';
import { nextRead } from '../../records/audience/schedule.ts';
import {
  holdChannel,
  instanceState,
  type Lease,
  type LivePost,
  livePost,
  type Settled,
  settle,
  stillWanted,
  takeLease,
} from './lease.ts';

type Input = BrokerInput<'audience.read'>;
type Outcome = BrokerAnswer<'audience.read'>['outcome'];

interface Reading {
  readonly deps: RefreshDeps;
  readonly post: LivePost;
  readonly lease: Lease;
  readonly source: Source;
  readonly keepHours: number;
  readonly signal: AbortSignal;
}

const PERMISSION_MISSING = 'comments_permission_missing';

type Failed = Extract<Outcome, 'failed' | 'rate_limited' | 'reconnect' | 'post_gone'>;

const FAILURE: ByKind<Failed> = {
  permanent: ({ code }) =>
    code === 'not_found' ? 'post_gone' : code === PERMISSION_MISSING ? 'reconnect' : 'failed',
  rate_limited: () => 'rate_limited',
  transient: () => 'failed',
  ambiguous: () => 'failed',
  duplicate: () => 'failed',
  auth_expired: () => 'failed',
  auth_revoked: () => 'failed',
  app_config: () => 'failed',
};

async function begin(deps: RefreshDeps, input: Input) {
  return await inWorkspace(deps, input.workspaceId, async (trx) => {
    const now = deps.now();
    const post = await livePost(trx, input, now);
    if (post === null) return 'skipped';
    await holdChannel(trx, post);
    const source = await sourceOf(trx, deps, post);
    if (source === null || source === 'unreadable') return 'skipped';
    const { audience } = source.entry.manifest;
    if (audience === undefined || source.entry.runtime.readAudience === undefined) return 'skipped';
    const lease = await takeLease(trx, post, now);
    if (lease === null) return 'busy';
    return { post, source, lease, keepHours: audienceKeepHours(audience) };
  });
}

async function ask(reading: Reading, source: Source): Promise<AudienceRead | ProviderError> {
  const { deps, post, signal } = reading;
  try {
    const read = await source.entry.runtime.readAudience?.(
      networkContext(deps, source.entry, signal, READ_MS),
      { ...source.input, remoteId: post.remoteId },
    );
    return read ?? { kind: 'permanent', code: 'unsupported' };
  } catch (err) {
    return toProviderFailure(err, 'none').error;
  }
}

// While publishing is paused no credential is renewed: a restored copy could use up a token the original still needs.
async function askAgain(reading: Reading): Promise<AudienceRead | ProviderError> {
  const { deps, post, source } = reading;
  const expired: ProviderError = { kind: 'auth_expired' };
  const { paused } = await inWorkspace(deps, post.workspaceId, instanceState);
  if (paused) return expired;
  const { fence } = source;
  const row = { workspaceId: post.workspaceId, credentialId: fence.id };
  const renewed = await renew(deps, row, fence.version);
  if (renewed !== 'refreshed') return expired;
  const fresh = await inWorkspace(deps, post.workspaceId, (trx) => sourceOf(trx, deps, post));
  if (fresh === null || fresh === 'unreadable') return expired;
  return await ask(reading, fresh);
}

function later(reading: Reading, failures: number): Temporal.Instant {
  const { deps, post, keepHours } = reading;
  return nextRead({ publishedAt: post.publishedAt, keepHours }, deps.now(), failures);
}

function pauseUntil(reading: Reading, error: ProviderError): Temporal.Instant {
  const now = reading.deps.now();
  const soonest = now.add({ minutes: 15 });
  const latest = now.add({ hours: reading.keepHours / 4 });
  if (error.kind !== 'rate_limited') return soonest;
  const [, middle] = [soonest, latest, error.resetAt].sort(Temporal.Instant.compare);
  return middle ?? soonest;
}

async function flag({ deps, post, source }: Reading, error: ProviderError): Promise<void> {
  const { workspaceId, accountId } = post;
  if (error.kind === 'auth_revoked') {
    await inWorkspace(deps, workspaceId, (trx) =>
      flagAccount(trx, {
        workspaceId,
        socialAccountId: accountId,
        fence: source.fence,
        incident: 'auth_revoked',
      }),
    );
  } else if (error.kind === 'app_config') {
    const { providerAppId } = source;
    const { code } = error;
    await inWorkspace(deps, workspaceId, (trx) =>
      flagApp(trx, { workspaceId, providerAppId, code }),
    );
  }
}

function settledAfter(reading: Reading, error: ProviderError, outcome: Failed): Settled {
  const failures = reading.lease.failures + 1;
  if (outcome === 'post_gone') return { outcome, nextReadAt: null, failures: 0 };
  const nextReadAt =
    outcome === 'rate_limited' ? pauseUntil(reading, error) : later(reading, failures);
  return { outcome, nextReadAt, failures };
}

async function failed(reading: Reading, error: ProviderError): Promise<Outcome> {
  const { deps, post, lease } = reading;
  const outcome = byKind(error, FAILURE);
  deps.logger.warn(
    { accountId: post.accountId, reason: error.kind },
    'the comments under a post could not be read',
  );
  await flag(reading, error);
  const settled = settledAfter(reading, error, outcome);
  return await inWorkspace(deps, post.workspaceId, async (trx) => {
    if (outcome === 'post_gone') {
      if (!(await stillWanted(trx, post, lease, deps.now()))) return 'dropped';
      const which = { by: 'destination', destinationId: post.destinationId } as const;
      await empty(trx, post.workspaceId, which, 'post_gone');
    }
    return (await settle(trx, post, lease, settled)) ? outcome : 'dropped';
  });
}

function settledWith(
  reading: Reading,
  read: AudienceRead,
): Settled & { outcome: 'complete' | 'partial' | 'rate_limited' } {
  const { stoppedBy } = read;
  if (stoppedBy === undefined) {
    const completeAt = reading.deps.now();
    const nextReadAt = later(reading, 0);
    return { outcome: 'complete', nextReadAt, failures: 0, completeAt, more: read.more };
  }
  const failures = reading.lease.failures + 1;
  if (stoppedBy.kind !== 'rate_limited') {
    return { outcome: 'partial', nextReadAt: later(reading, failures), failures };
  }
  return { outcome: 'rate_limited', nextReadAt: pauseUntil(reading, stoppedBy), failures };
}

async function store(reading: Reading, found: AudienceRead): Promise<Outcome> {
  const { deps, post, lease } = reading;
  const { workspaceId, destinationId, accountId } = post;
  const read: AudienceRead = { ...found, threads: withoutSecrets(found.threads) };
  if (read.stoppedBy !== undefined) await flag(reading, read.stoppedBy);
  const settled = settledWith(reading, read);
  return await inWorkspace(deps, workspaceId, async (trx) => {
    const now = deps.now();
    if (!(await stillWanted(trx, post, lease, now))) return 'dropped';
    const { epoch } = await instanceState(trx);
    const { recordKey } = lease;
    await record(trx, { workspaceId, destinationId, accountId, recordKey, epoch, now }, read);
    return (await settle(trx, post, lease, settled)) ? settled.outcome : 'dropped';
  });
}

// What can't be stored counts as a failed read, so the post waits its turn instead of coming first in every run.
async function giveUp(reading: Reading): Promise<void> {
  const { deps, post, lease } = reading;
  const settled = settledAfter(reading, { kind: 'transient' }, 'failed');
  await inWorkspace(deps, post.workspaceId, (trx) => settle(trx, post, lease, settled));
}

async function finish(reading: Reading, found: AudienceRead | ProviderError): Promise<Outcome> {
  try {
    return 'kind' in found ? await failed(reading, found) : await store(reading, found);
  } catch (err) {
    await giveUp(reading);
    throw err;
  }
}

export async function readAudience(
  deps: RefreshDeps,
  input: Input,
  signal: AbortSignal,
): Promise<BrokerAnswer<'audience.read'>> {
  const begun = await begin(deps, input);
  if (typeof begun === 'string') return { outcome: begun };
  const reading: Reading = { deps, signal, ...begun };
  let found = await ask(reading, reading.source);
  if ('kind' in found && found.kind === 'auth_expired') found = await askAgain(reading);
  return { outcome: await finish(reading, found) };
}
