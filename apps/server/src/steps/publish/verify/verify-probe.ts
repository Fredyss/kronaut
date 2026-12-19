import type { ItemAnchor, PublishContext } from '@kronaut/core';
import { toProviderFailure } from '@kronaut/providers/failure';
import { PROVIDER_EGRESS } from '../../../base/providers/providers.ts';
import { witnessVerifyAnswer } from '../evidence.ts';
import { errorFields } from '../plan.ts';
import { providerContext } from '../provider-context.ts';
import { StepRefused } from '../run/context.ts';
import type { PublishDeps } from '../task.ts';
import { type Call, inconclusive, type Probed, type VerifyRun } from './verify-run.ts';

function verifyContext(deps: PublishDeps, run: VerifyRun, call: Call): PublishContext {
  return providerContext(
    deps,
    {
      workspaceId: run.ref.workspaceId,
      destinationId: run.ref.id,
      attemptId: run.context.attemptId,
      claimedAttemptId: run.claimedAttemptId,
      entry: call.entry,
      steps: call.steps,
    },
    {
      signal: AbortSignal.timeout(PROVIDER_EGRESS.timeoutMs),
      signedUrlTtlSeconds: null,
      async enter(effect) {
        if (effect === 'public') throw new StepRefused('fenced');
      },
    },
  );
}

function found(outcome: {
  readonly remoteId: string;
  readonly url?: string;
  readonly anchor?: ItemAnchor;
}): Probed {
  return {
    kind: 'found',
    remoteId: outcome.remoteId,
    ...(outcome.url === undefined ? {} : { url: outcome.url }),
    ...(outcome.anchor === undefined ? {} : { anchor: outcome.anchor }),
  };
}

export async function probe(deps: PublishDeps, run: VerifyRun): Promise<Probed> {
  if (run.target.kind === 'skip') return run.target.probed;
  const { call } = run.target;
  const ctx = verifyContext(deps, run, call);
  const { runtime } = call.entry;
  try {
    if (run.poll && runtime.poll !== undefined) {
      const outcome = await runtime.poll(ctx, call.input);
      return outcome.kind === 'published'
        ? found(outcome)
        : { kind: 'pending', pollAfterMs: outcome.pollAfterMs };
    }
    if (runtime.verify === undefined) return inconclusive('verify_unsupported');
    const outcome = await runtime.verify(ctx, call.input);
    if (outcome.kind === 'absent') return witnessVerifyAnswer({ kind: 'absent' });
    if (outcome.kind !== 'found') return { kind: outcome.kind };
    return found(outcome);
  } catch (err) {
    const fields = errorFields(toProviderFailure(err, 'none').error);
    return inconclusive(fields.errorCode, fields.errorMessage);
  }
}
