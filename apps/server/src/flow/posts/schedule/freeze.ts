import { createHash } from 'node:crypto';
import { CONTENT_HASH_V, canonicalJson, type ValidationIssue } from '@kronaut/compose';
import type { TenantDb } from '@kronaut/db';
import type { ProviderRegistry } from '../../../base/providers/providers.ts';
import { enqueueShortLinks } from '../../../infrastructure/jobs/destination-jobs.ts';
import type { ContentProof } from '../../../policy/approval-policy/content-proof.ts';
import { type Proven, proveFrozen } from '../../../records/frozen-content/proof.ts';
import { SNAPSHOT_V } from '../../../records/frozen-content/snapshot.ts';
import { type DamagedMedia, holdPostOriginals } from './content.ts';
import { type Checked, inspect, preflightFailed, type Snapshot } from './preflight.ts';

export { FRESH_PUBLISH, UNFROZEN } from '../../../steps/publish/unfrozen.ts';

export interface FreezeTarget {
  readonly id: string;
  readonly index: number;
  readonly socialAccountId: string;
  readonly provider: string;
  readonly publishType: string;
  readonly deliveryMode: string;
  readonly settings: unknown;
  readonly variantId: string | null;
  readonly skipSignature: boolean;
  readonly held: { readonly signature: unknown } | null;
}

export interface Frozen {
  readonly id: string;
  readonly proof: ContentProof;
  readonly signature: unknown;
  readonly agentAuthored: boolean;
  readonly preflight: readonly ValidationIssue[];
  readonly ackedCodes: readonly string[];
}

export interface FreezeInput {
  readonly workspaceId: string;
  readonly postId: string;
  readonly postVersion: number;
  readonly targets: readonly FreezeTarget[];
  readonly acknowledged: ReadonlySet<string>;
  readonly damaged: DamagedMedia;
  readonly reason: 'submit' | 'schedule';
}

interface Hashed extends Checked {
  readonly proven: Proven;
}

async function insertRevision(
  trx: TenantDb,
  input: FreezeInput,
  snapshot: Snapshot,
  hashed: readonly Hashed[],
) {
  const { workspaceId, postId, postVersion } = input;
  await trx
    .insertInto('post_revisions')
    .values({
      workspace_id: workspaceId,
      post_id: postId,
      post_version: postVersion,
      snapshot: JSON.stringify(snapshot),
      snapshot_v: SNAPSHOT_V,
      content_hash: createHash('sha256').update(canonicalJson(snapshot), 'utf8').digest(),
      content_hash_v: CONTENT_HASH_V,
      reason: input.reason,
    })
    .execute();
  return await trx
    .insertInto('revision_destinations')
    .values(
      hashed.map(({ p, proven }) => ({
        workspace_id: workspaceId,
        post_id: postId,
        post_version: postVersion,
        social_account_id: p.target.socialAccountId,
        publish_type: p.target.publishType,
        variant_id: p.variantId,
        content_hash: proven.proof.hash,
        unsigned_hash: proven.unsigned?.hash ?? null,
      })),
    )
    .returning(['social_account_id', 'publish_type', 'agent_authored'])
    .execute();
}

export async function freeze(
  trx: TenantDb,
  providers: ProviderRegistry,
  input: FreezeInput,
): Promise<Frozen[]> {
  await holdPostOriginals(trx, input);
  const inspection = await inspect(trx, providers, input);
  if (inspection.details.length > 0) throw preflightFailed(inspection.details);
  if (inspection.kind === 'blocked') throw new Error('a blocked inspection always has details');
  const { snapshot, checked } = inspection;

  const hashed = await Promise.all(
    checked.map(async (entry) => ({ ...entry, proven: await proveFrozen(entry.resolved) })),
  );
  const rows = await insertRevision(trx, input, snapshot, hashed);
  for (const { p, resolved } of hashed) {
    if (resolved.destination.shorten === true) {
      await enqueueShortLinks(trx, { workspaceId: input.workspaceId, id: p.target.id });
    }
  }

  return hashed.map(({ p, resolved, issues, proven }) => {
    const row = rows.find(
      (r) =>
        r.social_account_id === p.target.socialAccountId && r.publish_type === p.target.publishType,
    );
    if (row === undefined) throw new Error('revision destination missing after insert');
    return {
      id: p.target.id,
      proof: proven.proof,
      signature: resolved.destination.signature ?? null,
      agentAuthored: row.agent_authored,
      preflight: issues,
      ackedCodes: [...new Set(issues.map((issue) => issue.code))].sort(),
    };
  });
}
