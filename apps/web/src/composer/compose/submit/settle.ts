import { stableJson } from '../../../base/api/idempotency.ts';
import type { Post } from '../../../records/posts/queries.ts';
import type { ComposeInput } from './compose-input.ts';
import { finishFingerprint } from './finish.ts';
import { refresh, type SavedDraft, type SaveSession } from './save-session.ts';
import { EarlierTryError, SubmitError, type SubmitTarget } from './submit-error.ts';
import { isScheduled, sameWhen } from './submit-opened.ts';

// Sent again under its key, the same request answers what the lost one did.
function repeatsLost(s: SaveSession, post: Post, { when, ...input }: ComposeInput): boolean {
  if (when.mode === 'draft') return false;
  return s.lost.at(-1)?.fingerprint === finishFingerprint(post, { ...input, when });
}

function mustRead(s: SaveSession, post: Post, input: ComposeInput, changed: boolean): boolean {
  const { when } = input;
  if (s.opened) {
    const isSure = s.keys.schedule === null && s.lost.length === 0 && !s.stale;
    return !isSure && (when.mode === 'draft' || sameWhen(post, when));
  }
  if (s.stale || post.publishSummary === 'in_review') return true;
  return s.lost.length > 0 && (changed || !repeatsLost(s, post, input));
}

// A new post gets a series only from a lost request, and neither a draft nor an edit stops that series.
export function canChange(
  s: SaveSession,
  { publishSummary, seriesId }: Post,
  changed: boolean,
): boolean {
  if (seriesId !== null && !s.opened) return false;
  if (publishSummary === 'in_review') return changed;
  return publishSummary === 'draft' || publishSummary === 'scheduled';
}

// The answer to a request that is sent again has its keys in another order than a post that is read.
function contentOf({ items, variants, destinations }: Post): string {
  const channels = destinations.map((d) => [
    [d.accountId, d.publishType, d.variant, d.sourceGroupId],
    [d.settings, d.deliveryMode, d.skipSignature],
  ]);
  return stableJson([items, variants, channels]);
}

function hasContentOf(post: Post, before: Post): boolean {
  return contentOf(post) === contentOf(before);
}

// A new version is someone else's unless the post is exactly what a request without an answer would have made of it.
function isOurs({ lost }: SaveSession, post: Post, before: Post): boolean {
  const newer = post.version - before.version;
  if (newer === 0) return true;
  if (!hasContentOf(post, before)) return false;
  return lost.some(({ makes }) => makes?.versions === newer && makes.is(post));
}

// A new post gets the content of the form again unless it surely has it. A draft gets it in any case, because a request
// that may still be running is refused by the newer version.
function settleNew(before: SavedDraft, post: Post): SavedDraft {
  const isKept = post.publishSummary !== 'draft' && hasContentOf(post, before.post);
  return { fingerprint: isKept ? before.fingerprint : '', post };
}

// The server refuses a request that was sent for an older version.
function mayStillRun({ lost }: SaveSession, post: Post, before: Post): boolean {
  return lost.length > 0 && post.version === before.version;
}

// Sent again under its key, a request that went through answers what the post was then, also once someone else changed
// it. An edit that got no answer can have made the one version that is newer.
function forgetOldAnswers(s: SaveSession, post: Post, before: Post): void {
  s.keys.unschedule = null;
  if (post.version !== before.version + 1) s.keys.update = null;
}

// An opened post that someone else changed keeps the version it was opened on, so the server refuses to write over it.
function settleOpened(s: SaveSession, before: SavedDraft, post: Post): SavedDraft {
  const isDraft = post.publishSummary === 'draft';
  if (isOurs(s, post, before.post)) {
    const overdue = isDraft && mayStillRun(s, post, before.post);
    return { fingerprint: before.fingerprint, post, overdue };
  }
  forgetOldAnswers(s, post, before.post);
  const opened = { fingerprint: '', post: before.post };
  return isDraft ? { ...opened, fingerprint: before.fingerprint, theirs: post } : opened;
}

// Nothing is in doubt, so an opened post in review is saved as it would be without the read.
function isUntouched(s: SaveSession, post: Post, before: Post): boolean {
  if (!s.opened || s.lost.length > 0) return false;
  return post.version === before.version && post.publishSummary === before.publishSummary;
}

// A write that got no answer may have gone through, so the copy here can't say what the post is.
export async function settlePending(
  s: SaveSession,
  input: ComposeInput,
  fingerprint: string,
  accounts: readonly SubmitTarget[],
): Promise<void> {
  const current = s.draft;
  if (current === null) return;
  const changed = current.fingerprint !== fingerprint;
  if (!mustRead(s, current.post, input, changed)) return;
  const post = await refresh(s, current.post).catch((error: unknown) => {
    throw new SubmitError('unschedule', error, accounts);
  });
  if (!isUntouched(s, post, current.post) && !canChange(s, post, changed)) {
    throw new SubmitError('schedule', new EarlierTryError(post.id), accounts);
  }
  if (isScheduled(current.post) && post.publishSummary === 'draft') s.unscheduled = true;
  s.keys.schedule = null;
  s.draft = s.opened ? settleOpened(s, current, post) : settleNew(current, post);
  if (!mayStillRun(s, post, current.post)) s.lost = [];
  s.stale = s.draft.post !== post;
}
