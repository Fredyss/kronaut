import type { TenantDb } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import type { IssueDetail } from '../../base/http/errors.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import type { OriginalState } from '../../records/original-availability/original.ts';

export interface PostRouteDeps {
  readonly providers: ProviderRegistry;
  readonly store: MediaStore;
}

export interface MediaPreview {
  readonly kind: 'image' | 'video';
  readonly previewUrl: string | null;
  readonly durationMs: number | null;
  readonly original: OriginalState | null;
}

export interface MediaPreviews {
  find(
    trx: TenantDb,
    workspaceId: string,
    assetIds: readonly string[],
    ttlSeconds: number,
  ): Promise<ReadonlyMap<string, MediaPreview>>;
}

export interface Resolving {
  readonly trx: TenantDb;
  readonly workspaceId: string;
  readonly details: IssueDetail[];
  readonly had?: ReadonlySet<string>;
}
