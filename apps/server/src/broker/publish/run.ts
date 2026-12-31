import { randomUUID } from 'node:crypto';
import type { ProviderError, PublishInput, PublishOutcome } from '@kronaut/core';
import { toProviderFailure } from '@kronaut/providers/failure';
import { faultOf } from '../../base/broker/provider-fault.ts';
import { withoutSecrets } from '../../base/broker/secrets.ts';
import { canRefresh } from '../../base/providers/expiry.ts';
import { inWorkspace } from '../../broker-steps/network/deps.ts';
import { flagAccount, flagApp } from '../../broker-steps/refresh/incidents.ts';
import { refreshCredential } from '../../broker-steps/refresh/refresh.ts';
import { makeLinks } from '../../broker-steps/shorten/make-links.ts';
import { type BeginResult, type Begun, begin, type RunAnswer, type RunInput } from './begin.ts';
import { type RunContext, runContext } from './context.ts';
import type { PublishRunDeps } from './deps.ts';
import { flagRefused, type Live, saveLive, saveRefusal } from './record.ts';
import { withTries } from './tries.ts';

type RefreshAnswer = Extract<RunAnswer, { kind: 'failed' }>['refresh'];

const SETTLED: RunAnswer = { kind: 'settled' };
const LINKS_MS = 10_000;
const TOKEN_LEFT_MS = 60_000;

// Shortening may only ever fall back to the long link, so nothing here can fail the run.
async function ensureLinks(deps: PublishRunDeps, input: RunInput): Promise<void> {
  const { workspaceId, destinationId } = input;
  const { http, budgetMs = LINKS_MS } = deps.shortLinks;
  try {
    await makeLinks({ ...deps, http }, { workspaceId, id: destinationId }, budgetMs);
  } catch {
    deps.logger.warn({ destinationId }, 'short links were not made before the send');
  }
}

function networkInput(begun: Begun, input: RunInput): PublishInput<unknown, unknown> | null {
  const { content, item, chain, state } = begun;
  const { manifest, runtime } = content.entry;
  const settings = manifest.settings.safeParse(content.resolved.destination.settings);
  if (!settings.success) return null;
  return {
    ...begun.call.input((value) => runtime.parseCredentials(value)),
    destinationId: input.destinationId,
    attemptNo: begun.attemptNo,
    postType: content.postType.id,
    settings: settings.data,
    ...(input.consent === undefined ? {} : { consent: input.consent }),
    items: [item],
    ...(chain.length === 0 ? {} : { chain }),
    state: (state ?? {}) as PublishInput<unknown, unknown>['state'],
  };
}

function flagTarget(begun: Begun) {
  const { accountId, attemptId, call, part, providerAppId } = begun;
  return { workspaceId: part.workspaceId, accountId, attemptId, providerAppId, fence: call.fence };
}

async function saveOutcome(
  deps: PublishRunDeps,
  begun: Begun,
  run: RunContext,
  live: Live,
): Promise<RunAnswer> {
  try {
    await withTries(() =>
      inWorkspace(deps, begun.part.workspaceId, (trx) => saveLive(trx, begun, run.sendId(), live)),
    );
  } catch (err) {
    const { destinationId, position } = begun.part;
    const remoteId = withoutSecrets(live.remoteId);
    deps.logger.error({ destinationId, position, remoteId }, 'a post is live but has no record');
    throw err;
  }
  return SETTLED;
}

async function refresh(deps: PublishRunDeps, begun: Begun): Promise<RefreshAnswer> {
  const { workspaceId } = begun.part;
  const { id, version } = begun.call.fence;
  const target = { workspaceId, credentialId: id, expectedVersion: version };
  const outcome = await refreshCredential(deps, target, 'wait');
  const { accountId, attemptId: correlationId, providerAppId } = begun;
  if (outcome.kind === 'refreshed') return 'refreshed';
  if (outcome.kind === 'app') {
    const { code } = outcome;
    await inWorkspace(deps, workspaceId, (trx) =>
      flagApp(trx, { workspaceId, providerAppId, code, correlationId }),
    );
    return 'app';
  }
  if (outcome.kind !== 'rejected') return 'later';
  await inWorkspace(deps, workspaceId, (trx) =>
    flagAccount(trx, {
      workspaceId,
      socialAccountId: accountId,
      fence: { id, version: outcome.fromVersion },
      incident: outcome.lost ? 'refresh_token_lost' : 'auth_revoked',
      correlationId,
    }),
  );
  return outcome.lost ? 'lost' : 'rejected';
}

async function settleError(
  deps: PublishRunDeps,
  begun: Begun,
  run: RunContext,
  failure: { readonly error: ProviderError; readonly afterRefresh: boolean },
): Promise<RunAnswer> {
  const { error } = failure;
  const { workspaceId } = begun.part;
  if (error.kind === 'duplicate' && error.remoteId !== undefined) {
    return await saveOutcome(deps, begun, run, { remoteId: error.remoteId });
  }
  const sendId = run.sendId();
  if (sendId !== null) {
    await withTries(() =>
      inWorkspace(deps, workspaceId, async (trx) => {
        await saveRefusal(trx, begun, sendId, error);
        await flagRefused(trx, flagTarget(begun), error);
      }),
    );
    return { kind: 'settled', error: faultOf(error) };
  }
  if (error.kind === 'auth_expired' && !failure.afterRefresh && canRefresh(begun.content.entry)) {
    return { kind: 'failed', error: faultOf(error), refresh: await refresh(deps, begun) };
  }
  await inWorkspace(deps, workspaceId, (trx) => flagRefused(trx, flagTarget(begun), error));
  return { kind: 'failed', error: faultOf(error) };
}

// The ends that come from this side, not from the network.
function endedHere(run: RunContext, signal: AbortSignal): RunAnswer | null {
  const reason = run.refusal();
  // A post type can have a second public step. Refused there, the first one may be live.
  if (reason !== null) return run.sendId() === null ? { kind: 'refused', reason } : SETTLED;
  if (run.sendId() !== null) return null;
  if (run.mediaChanged()) return { kind: 'invalid', code: 'snapshot_invalid' };
  return signal.aborted ? { kind: 'refused', reason: 'stopping' } : null;
}

// A network that refuses a token only at the public step leaves the post in doubt, so one that is known to be over is
// renewed before anything is sent.
function tokenIsOver(deps: PublishRunDeps, { call, content }: Begun): boolean {
  if (!canRefresh(content.entry) || call.accessExpiresAt === null) return false;
  return call.accessExpiresAt.getTime() <= deps.now().epochMilliseconds + TOKEN_LEFT_MS;
}

async function send(
  deps: PublishRunDeps,
  begun: Begun,
  input: RunInput,
  signal: AbortSignal,
): Promise<RunAnswer> {
  const { runtime } = begun.content.entry;
  const network = networkInput(begun, input);
  if (network === null) return { kind: 'invalid', code: 'preflight_invalid' };
  const run = runContext(deps, begun, input, signal);
  let outcome: PublishOutcome;
  try {
    outcome = await runtime.publish(run.ctx, network);
  } catch (err) {
    const ended = endedHere(run, signal);
    if (ended !== null) return ended;
    const { error } = toProviderFailure(err, run.effect());
    return await settleError(deps, begun, run, { error, afterRefresh: input.afterRefresh });
  } finally {
    run.end();
  }
  if (outcome.kind === 'pending') return { kind: 'pending', pollAfterMs: outcome.pollAfterMs };
  return await saveOutcome(deps, begun, run, outcome);
}

async function beginAgain(deps: PublishRunDeps, input: RunInput, runId: string) {
  const begun = await begin(deps, input, { runId, linksTried: true });
  if (begun.kind === 'links_first') throw new Error('short links were tried already');
  return begun;
}

async function runPart(
  deps: PublishRunDeps,
  input: RunInput,
  signal: AbortSignal,
): Promise<RunAnswer> {
  const runId = randomUUID();
  let begun: BeginResult = await begin(deps, input, { runId, linksTried: false });
  if (begun.kind === 'links_first') {
    await ensureLinks(deps, input);
    begun = await beginAgain(deps, input, runId);
  }
  if (begun.kind === 'answer') return begun.answer;
  if (signal.aborted) return { kind: 'refused', reason: 'stopping' };
  const early = !input.afterRefresh && tokenIsOver(deps, begun);
  if (early) {
    const renewed = await refresh(deps, begun);
    if (renewed !== 'refreshed') {
      return { kind: 'failed', error: faultOf({ kind: 'auth_expired' }), refresh: renewed };
    }
    begun = await beginAgain(deps, input, runId);
    if (begun.kind === 'answer') return begun.answer;
    if (signal.aborted) return { kind: 'refused', reason: 'stopping' };
  }
  // A network that refuses the new token too won't take another one.
  return await send(deps, begun, { ...input, afterRefresh: input.afterRefresh || early }, signal);
}

export async function runPublish(
  deps: PublishRunDeps,
  input: RunInput,
  signal: AbortSignal,
): Promise<RunAnswer> {
  const leave = deps.alive.enter(input.destinationId);
  if (leave === null) return { kind: 'refused', reason: 'running' };
  try {
    return await runPart(deps, input, AbortSignal.any([signal, deps.stopping]));
  } finally {
    leave();
  }
}
