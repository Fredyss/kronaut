import { stableJson } from '../../../base/api/idempotency.ts';
import type { Post } from '../../../records/posts/queries.ts';
import type { ComposeInput } from './compose-input.ts';
import { finishFingerprint } from './finish.ts';
import { holds, refresh, type SavedDraft, type SaveSession } from './save-session.ts';
import { EarlierTryError, SubmitError, type SubmitTarget } from './submit-error.ts';
import { isScheduled, sameWhen } from './submit-opened.ts';

// Sent again under its key, the same request answers what the lost one did.
function repeatsLost(s: SaveSession, post: Post, { when, ...input }: ComposeInput): boolean {
  if (when.mode === 'draft') return false;
  return s.lost.at(-1)?.fingerprint === finishFingerprint(post, { ...input, when });
}

function mustRead(s: SaveSession, draft: SavedDraft, input: ComposeInput, held: boolean): boolean {
  const { when } = input;
  const { post, asked } = draft;
  if (s.opened) {
    const isSure = s.keys.schedule === null && s.lost.length === 0 && !s.stale && asked !== true;
    return !isSure && (when.mode === 'draft' || sameWhen(post, when));
  }
  if (s.stale || post.publishSummary === 'in_review') return true;
  return s.lost.length > 0 && (!held || !repeatsLost(s, post, input));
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

function mayBeOwnEdit({ lost }: SaveSession, { doubt }: SavedDraft): boolean {
  return doubt === 'edit' || lost.some(({ slot, makes }) => slot === 'update' && !makes);
}

// An opened post that someone else changed keeps the version it was opened on, so the server refuses to write over it.
function settleOpened(s: SaveSession, before: SavedDraft, post: Post): SavedDraft {
  const { fingerprint } = before;
  const isDraft = post.publishSummary === 'draft';
  if (isOurs(s, post, before.post)) {
    const overdue = isDraft && mayStillRun(s, post, before.post);
    const isNew = before.asked === true || before.post.publishSummary !== 'in_review';
    return { fingerprint, post, overdue, asked: isNew && post.publishSummary === 'in_review' };
  }
  forgetOldAnswers(s, post, before.post);
  const opened = { fingerprint, post: before.post };
  if (mayBeOwnEdit(s, before)) return { ...opened, doubt: 'edit' };
  return isDraft ? { ...opened, theirs: post } : { ...opened, doubt: 'change' };
}

// An opened post in review is saved as it would be without the read when nothing is in doubt. All that can be in doubt
// on a canceled one is the edit that brings it back, and that is sent again.
function isUntouched(s: SaveSession, post: Post, before: SavedDraft): boolean {
  const { version, publishSummary } = before.post;
  if (!s.opened || before.asked === true) return false;
  if (post.version !== version || post.publishSummary !== publishSummary) return false;
  return s.lost.length === 0 || publishSummary === 'canceled';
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
  if (!mustRead(s, current, input, holds(current, fingerprint))) return;
  const post = await refresh(s, current.post).catch((error: unknown) => {
    throw new SubmitError('unschedule', error, accounts);
  });
  const changed = current.fingerprint !== fingerprint;
  if (!isUntouched(s, post, current) && !canChange(s, post, changed)) {
    throw new SubmitError('schedule', new EarlierTryError(post.id), accounts);
  }
  if (isScheduled(current.post) && post.publishSummary === 'draft') s.unscheduled = true;
  s.keys.schedule = null;
  s.draft = s.opened ? settleOpened(s, current, post) : settleNew(current, post);
  if (!mayStillRun(s, post, current.post)) s.lost = [];
  s.stale = s.draft.post !== post;
}
