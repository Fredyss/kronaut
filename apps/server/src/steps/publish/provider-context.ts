import type { PostStep, ProviderState, PublishContext, StepEffect } from '@kronaut/core';
import { sql } from 'kysely';
import { SYSTEM } from '../../access/post-access/lock.ts';
import { createBaseContext, type ProviderEntry } from '../../base/providers/providers.ts';
import type { PublishDeps } from './task.ts';

export interface ContextScope {
  readonly workspaceId: string;
  readonly destinationId: string;
  readonly attemptId: string;
  readonly claimedAttemptId: string;
  readonly entry: ProviderEntry;
  readonly steps: readonly PostStep[];
}

export interface ContextRules {
  readonly signal: AbortSignal;
  readonly signedUrlTtlSeconds: ((mediaId: string) => number) | null;
  enter(effect: StepEffect): Promise<void>;
}

async function writeState(deps: PublishDeps, scope: ContextScope, state: ProviderState) {
  const { workspaceId, destinationId, claimedAttemptId } = scope;
  await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
    trx
      .updateTable('post_destinations')
      .set({ provider_state: sql`${JSON.stringify(state)}::jsonb` })
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', destinationId)
      .where('claimed_attempt_id', '=', claimedAttemptId)
      .execute(),
  );
}

export function providerContext(
  deps: PublishDeps,
  scope: ContextScope,
  rules: ContextRules,
): PublishContext {
  const { workspaceId, entry } = scope;
  const logger = deps.logger.child({
    destinationId: scope.destinationId,
    attemptId: scope.attemptId,
    provider: entry.manifest.id,
  });
  const ttl = rules.signedUrlTtlSeconds;
  return {
    ...createBaseContext(entry, logger, rules.signal, deps.now),
    media: {
      signedUrl: (mediaId) =>
        ttl === null
          ? Promise.reject(new Error('a verifier cannot sign media URLs'))
          : deps.media.signedUrl(workspaceId, mediaId, ttl(mediaId)),
      read: (mediaId) => deps.media.read(workspaceId, mediaId),
    },
    async step(stepId) {
      const spec = scope.steps.find((step) => step.id === stepId);
      if (spec === undefined) throw new Error(`unknown step ${stepId}`);
      await rules.enter(spec.effect);
    },
    checkpoint: (state) => writeState(deps, scope, state),
  };
}
