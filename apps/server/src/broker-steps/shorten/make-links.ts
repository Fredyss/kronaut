import type { Actor } from '@kronaut/db';
import type { HttpClient } from '@kronaut/egress';
import type { DestinationJob } from '../../infrastructure/jobs/destination-jobs.ts';
import { createLinks } from '../../records/short-links/create.ts';
import type { NetworkDeps } from '../network/deps.ts';
import { linkSource } from './source.ts';

const SYSTEM: Actor = { kind: 'system' };

export interface LinkMakerDeps extends Pick<NetworkDeps, 'db' | 'keyring' | 'providers'> {
  readonly http: HttpClient;
}

// Makes the short links a destination still lacks, and says how many are waiting for another try.
export async function makeLinks(
  deps: LinkMakerDeps,
  { workspaceId, id }: DestinationJob,
  budgetMs: number,
): Promise<number> {
  const source = await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
    linkSource(deps, trx, { workspaceId, id }),
  );
  if (source === null || source.links.length === 0) return 0;
  return await createLinks(deps, {
    workspaceId,
    destinationId: id,
    source: source.provider,
    links: source.links,
    signal: AbortSignal.timeout(budgetMs),
  });
}
