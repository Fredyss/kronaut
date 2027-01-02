import { type IssueCode, type ValidationIssue, validate, validateSettings } from '@kronaut/compose';
import type { PostTypeSpec, PublishItem } from '@kronaut/core';
import type { ProviderEntry } from '../../base/providers/providers.ts';
import {
  draftItems,
  publishItems,
  type ResolvedDestination,
} from '../../records/frozen-content/snapshot.ts';
import { setsCoverLater } from '../../records/video-covers/covers.ts';

const COVER_ISSUES: ReadonlySet<IssueCode> = new Set(['cover_type_unsupported', 'cover_too_large']);

export interface Checked {
  readonly kind: 'checked';
  readonly items: readonly PublishItem[];
  readonly postType: PostTypeSpec;
}

export interface InputToCheck {
  readonly publishType: string;
  readonly capabilities: unknown;
  readonly entry: ProviderEntry;
  readonly resolved: ResolvedDestination;
  readonly acked: ReadonlySet<string>;
}

// The rules of the network may have changed since the content was frozen. The broker opens the secrets later.
export function checkInput({
  publishType,
  capabilities,
  entry,
  resolved,
  acked,
}: InputToCheck): Checked | { readonly kind: 'fail'; readonly issue: string } {
  const { manifest } = entry;
  const fail = (issue: string) => ({ kind: 'fail', issue }) as const;
  const postType = manifest.postTypes.find((spec) => spec.id === publishType);
  // Such a cover has a result of its own, so it never keeps the video back.
  const passes = (code: IssueCode) =>
    acked.has(code) ||
    (COVER_ISSUES.has(code) && postType !== undefined && setsCoverLater(postType));
  const unacked = (issues: readonly ValidationIssue[]) =>
    issues.find(({ code }) => !passes(code))?.code;
  const issue = unacked(validate(manifest, publishType, draftItems(resolved), capabilities));
  if (issue !== undefined) return fail(issue);
  if (postType === undefined) return fail('unknown_post_type');
  const settings = manifest.settings.safeParse(resolved.destination.settings);
  if (!settings.success) return fail('settings_invalid');
  const missing = unacked(validateSettings(manifest, settings.data));
  if (missing !== undefined) return fail(missing);
  return { kind: 'checked', items: publishItems(resolved), postType };
}
