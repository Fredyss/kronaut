import type { TenantDb } from '@kronaut/db';
import type { ContentProof } from '../../policy/approval-policy/content-proof.ts';
import { proveContent } from './proof.ts';
import { parseSnapshot, type ResolvedDestination, resolveDestination } from './snapshot.ts';

export interface FrozenSource {
  readonly workspaceId: string;
  readonly postId: string;
  readonly frozenPostVersion: number;
  readonly socialAccountId: string;
  readonly publishType: string;
}

export interface FrozenContent {
  readonly resolved: ResolvedDestination;
  readonly prove: () => Promise<ContentProof>;
}

export async function readResolved(
  trx: TenantDb,
  source: FrozenSource,
): Promise<ResolvedDestination | undefined> {
  const revision = await trx
    .selectFrom('post_revisions')
    .select('snapshot')
    .where('workspace_id', '=', source.workspaceId)
    .where('post_id', '=', source.postId)
    .where('post_version', '=', source.frozenPostVersion)
    .executeTakeFirst();
  try {
    return resolveDestination(parseSnapshot(revision?.snapshot), {
      socialAccountId: source.socialAccountId,
      publishType: source.publishType,
    });
  } catch {
    return undefined;
  }
}

export async function readFrozen(
  trx: TenantDb,
  source: FrozenSource,
): Promise<FrozenContent | undefined> {
  const resolved = await readResolved(trx, source);
  if (resolved === undefined) return undefined;
  let proof: Promise<ContentProof> | undefined;
  return { resolved, prove: () => (proof ??= proveContent(resolved)) };
}
