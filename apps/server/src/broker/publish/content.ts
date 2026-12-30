import type { PostTypeSpec, PublishItem } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { ProviderEntry, ProviderRegistry } from '../../base/providers/providers.ts';
import { readFrozen } from '../../records/frozen-content/read.ts';
import { publishItems, type ResolvedDestination } from '../../records/frozen-content/snapshot.ts';
import type { SendKey } from '../../records/sends/read.ts';
import { frozenSkips } from '../../steps/publish/chain.ts';
import type { LockedDestination } from './lock.ts';

export interface Content {
  readonly entry: ProviderEntry;
  readonly postType: PostTypeSpec;
  readonly resolved: ResolvedDestination;
  // Without the parts that the network can't take.
  readonly items: readonly PublishItem[];
}

export type ContentFault = 'snapshot_invalid' | 'provider_unavailable' | 'preflight_invalid';

// The content of the revision the destination names, once its hash was worked out again and is the destination's.
export async function readContent(
  trx: TenantDb,
  providers: ProviderRegistry,
  key: SendKey,
  dest: LockedDestination,
): Promise<Content | ContentFault> {
  if (dest.frozen_post_version === null || dest.content_hash === null) return 'snapshot_invalid';
  const frozen = await readFrozen(trx, {
    workspaceId: key.workspaceId,
    postId: dest.post_id,
    frozenPostVersion: dest.frozen_post_version,
    socialAccountId: dest.social_account_id,
    publishType: dest.publish_type,
  });
  if (frozen === undefined) return 'snapshot_invalid';
  const { resolved } = frozen;
  if (resolved.destination.provider !== dest.provider) return 'snapshot_invalid';
  const proof = await frozen.prove().catch(() => null);
  if (proof === null || !proof.hash.equals(dest.content_hash)) return 'snapshot_invalid';
  const entry = providers.get(dest.provider);
  if (entry === undefined) return 'provider_unavailable';
  const postType = entry.manifest.postTypes.find((spec) => spec.id === dest.publish_type);
  if (postType === undefined) return 'preflight_invalid';
  const items = publishItems(resolved);
  const skipped = frozenSkips(postType, items);
  return {
    entry,
    postType,
    resolved,
    items: items.filter((item) => !skipped.has(item.position)),
  };
}
