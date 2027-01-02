import type { TenantDb } from '@kronaut/db';
import type { MediaStore } from '@kronaut/media';
import type { IssueDetail } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import type { OriginalState } from '../../records/original-availability/original.ts';

export interface PostRouteDeps {
  readonly providers: ProviderRegistry;
  readonly store: MediaStore;
}

export interface Moment {
  readonly videoId: string;
  readonly atMs: number;
}

export type StillProblem =
  'moment_unreadable' | 'moment_too_slow' | 'moment_no_room' | 'media_damaged';

export type SavedStill = { readonly id: string } | { readonly code: StillProblem };

export interface HeldStills {
  // Those that are in the library already, to be locked in one statement with the draft's other media.
  readonly pictures: readonly string[];
  // Those that a picture was taken of, for holdOriginals.
  readonly videos: readonly string[];
  save(moment: Moment): Promise<SavedStill>;
}

export interface TakenStills {
  // Has to come before the draft locks any medium: whoever stores the same picture has its key and then waits for its row.
  hold(trx: TenantDb): Promise<HeldStills>;
}

export interface Stills {
  // Takes the pictures before the draft's transaction starts, because that can take seconds.
  take(ctx: RequestContext, workspaceId: string, moments: readonly Moment[]): Promise<TakenStills>;
}

export interface DraftRouteDeps extends PostRouteDeps {
  readonly stills: Stills;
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
  // Missing where drafts are made in bulk or by a job: there a cover can only be an image.
  readonly stills?: TakenStills | undefined;
}

export interface ResolvingItems extends Resolving {
  readonly had: ReadonlySet<string>;
  readonly originals: ReadonlyMap<string, OriginalState | null>;
  readonly held: HeldStills | undefined;
}
