import { randomInt } from 'node:crypto';
import type { Database } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import type { Task } from 'graphile-worker';
import type { Logger } from 'pino';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import type { MediaAccess } from '../../actors/media/access.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import type { DestinationJob } from '../../infrastructure/jobs/destination-jobs.ts';
import type { RandomInt } from './backoff.ts';
import { closeAttempt, finalize } from './finalize.ts';
import { askToPublish } from './run/ask.ts';
import { claim } from './run/claim.ts';
import { LEASE_HEARTBEAT_MS } from './run/lease.ts';

export interface PublishDeps {
  readonly db: Database;
  readonly broker: BrokerClient;
  readonly providers: ProviderRegistry;
  readonly media: MediaAccess;
  readonly store: MediaStore;
  readonly logger: Logger;
  readonly workerId: string;
  readonly now: () => Temporal.Instant;
  readonly randomInt: RandomInt;
  readonly heartbeatMs: number;
}

export type PublishDepsInput = Omit<PublishDeps, 'now' | 'randomInt' | 'heartbeatMs'> &
  Partial<Pick<PublishDeps, 'now' | 'randomInt' | 'heartbeatMs'>>;

const PayloadSchema = z.object({ workspaceId: z.uuid(), id: z.uuid() });

export function publishDeps(input: PublishDepsInput): PublishDeps {
  return {
    now: () => Temporal.Now.instant(),
    randomInt,
    heartbeatMs: LEASE_HEARTBEAT_MS,
    ...input,
  };
}

export async function runPublish(
  deps: PublishDeps,
  job: DestinationJob,
  stopping?: AbortSignal,
): Promise<void> {
  // Without the broker nothing is claimed, so no attempt is counted. The sweep of due posts asks again in a minute.
  const ready = await deps.broker.call('ping', {});
  if (ready.kind !== 'answer') {
    deps.logger.warn({ destinationId: job.id }, 'the broker does not answer; the post waits');
    return;
  }
  const result = await claim(deps, job);
  if (result.kind !== 'claimed') return;
  const { claimed } = result;
  const answer = await askToPublish(deps, claimed, stopping);
  const taken =
    answer.kind === 'refused' && (answer.reason === 'fenced' || answer.reason === 'lease_lost');
  if (taken) await closeAttempt(deps, claimed);
  else await finalize(deps, claimed, answer);
}

export function publishTask(deps: PublishDeps): Task {
  return async (payload, helpers) => {
    const parsed = PayloadSchema.safeParse(payload);
    if (!parsed.success) {
      deps.logger.error('publish job payload is invalid');
      return;
    }
    try {
      await runPublish(deps, parsed.data, helpers.abortSignal);
    } catch (err) {
      deps.logger.error({ err, destinationId: parsed.data.id }, 'publish job failed');
      throw err;
    }
  };
}
