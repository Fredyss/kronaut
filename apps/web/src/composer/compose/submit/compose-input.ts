import type { TiktokConsent } from '../../../base/providers/tiktok/consent.ts';
import type { Repeat } from '../../../content/series/rule-text.ts';
import type { Doc } from '../../../records/posts/doc.ts';
import type { Destination } from '../../../records/posts/queries.ts';

export interface ComposeImage {
  readonly id: string;
  readonly file: File | null;
  readonly altText: string;
  readonly aiGenerated: boolean;
}

export type ComposeCover =
  | { readonly kind: 'image'; readonly image: ComposeImage }
  | { readonly kind: 'moment'; readonly atMs: number };

export interface ComposeVideo {
  readonly id: string;
  readonly altText: string;
  readonly cover?: ComposeCover | null;
}

export interface ComposePart {
  readonly doc: Doc;
  readonly delayMinutes?: number | null;
}

export interface ComposeContent {
  readonly doc: Doc;
  readonly images: readonly ComposeImage[];
  readonly video: ComposeVideo | null;
  readonly replies: readonly ComposePart[];
  readonly comment: ComposePart | null;
}

export interface ComposeDestination {
  readonly accountId: string;
  readonly publishType: string;
  readonly variant: number | null;
  readonly settings?: Destination['settings'];
  readonly deliveryMode?: Destination['deliveryMode'];
  readonly skipSignature?: boolean;
  readonly sourceGroupId?: string;
}

export type ScheduleWhen =
  | { readonly mode: 'asap' }
  | { readonly mode: 'queue' }
  | {
      readonly mode: 'instant';
      readonly scheduleLocal: string;
      readonly scheduleTz: string;
      readonly repeat?: Repeat;
    };

export type ComposeWhen = { readonly mode: 'draft' } | ScheduleWhen;

export interface ComposeInput {
  readonly content: ComposeContent;
  readonly variants: readonly ComposeContent[];
  readonly destinations: readonly ComposeDestination[];
  readonly when: ComposeWhen;
  readonly request: { readonly note: string } | null;
  readonly tags: readonly string[];
  readonly consent?: ReadonlyMap<string, TiktokConsent>;
  readonly acknowledgeDuplicate?: boolean;
}
