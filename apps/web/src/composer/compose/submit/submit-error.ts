import { errorDetails } from '../../../base/api/errors.ts';
import type { Post } from '../../../records/posts/queries.ts';
import { destinationIndex } from '../issues.ts';

export interface SubmitTarget {
  readonly accountId: string;
  readonly variant: number | null;
}

// A refusal of a saved post counts the destinations as the post lists them, also those that the form leaves out.
export function savedTargets({ destinations }: Post): SubmitTarget[] {
  return destinations.map(({ accountId, variant }) => ({ accountId, variant }));
}

export interface FailedImage {
  readonly index: number;
  readonly variant: number | null;
  readonly cover?: boolean;
}

export type SubmitStep =
  | 'upload'
  | 'unschedule'
  | 'create'
  | 'update'
  | 'tags'
  | 'tags_opened'
  | 'tags_unscheduled'
  | 'schedule'
  | 'request';

export function consentMissing(error: SubmitError | null): boolean {
  if (error === null) return false;
  return errorDetails(error.cause).some(
    (detail) => detail.code === 'setting_required' && detail.path.includes('.consent.'),
  );
}

export class MarkedImageError extends Error {
  constructor() {
    super('the image is already marked as AI-generated');
    this.name = 'MarkedImageError';
  }
}

export class PastTimeError extends Error {
  constructor() {
    super('the chosen time passed while saving');
    this.name = 'PastTimeError';
  }
}

export class EarlierTryError extends Error {
  readonly postId: string;

  constructor(postId: string) {
    super('the post moved on, so this form can no longer change it');
    this.name = 'EarlierTryError';
    this.postId = postId;
  }
}

export interface KeptPost {
  readonly postId: string | null;
}

export class SubmitError extends Error {
  readonly step: SubmitStep;
  readonly destinations: readonly SubmitTarget[];
  readonly image: FailedImage | null;
  unscheduled = false;
  nowDraft = false;
  offSchedule = false;
  outdated = false;
  kept: KeptPost | null = null;

  constructor(
    step: SubmitStep,
    cause: unknown,
    destinations: readonly SubmitTarget[],
    image: FailedImage | null = null,
  ) {
    super(`compose ${step} failed`, { cause });
    this.name = 'SubmitError';
    this.step = step;
    this.destinations = destinations;
    this.image = image;
  }
}

export function isStalePick(detail: { readonly path: string; readonly code: string }): boolean {
  return (
    detail.path.endsWith('.sourceGroupId') &&
    (detail.code === 'not_in_group' || detail.code === 'not_found')
  );
}

export function stalePickAccounts(error: SubmitError): string[] {
  const accounts = new Set<string>();
  for (const detail of errorDetails(error.cause)) {
    if (!isStalePick(detail)) continue;
    const index = destinationIndex(detail.path);
    const accountId = index === null ? undefined : error.destinations[index]?.accountId;
    if (accountId !== undefined) accounts.add(accountId);
  }
  return [...accounts];
}
