import type { TenantDb } from '@kronaut/db';
import type { IssueDetail } from '../../base/http/errors.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';

export interface PostRouteDeps {
  readonly providers: ProviderRegistry;
}

export interface MediaPreview {
  readonly kind: 'image' | 'video';
  readonly previewUrl: string | null;
  readonly durationMs: number | null;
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
}
