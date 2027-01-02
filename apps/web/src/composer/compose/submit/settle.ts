import type { Post } from '../../../records/posts/queries.ts';
import type { ComposeInput } from './compose-input.ts';
import { finishFingerprint } from './finish.ts';
import { refresh, type SavedDraft, type SaveSession } from './save-session.ts';
import { EarlierTryError, SubmitError, type SubmitTarget } from './submit-error.ts';
import { isScheduled, sameWhen } from './submit-opened.ts';

// Sent again under its key, the same request answers what the lost one did.
function repeatsLost(s: SaveSession, post: Post, { when, ...input }: ComposeInput): boolean {
  if (when.mode === 'draft') return false;
  return s.lost?.fingerprint === finishFingerprint(post, { ...input, when });
}

function mustRead(s: SaveSession, post: Post, input: ComposeInput, changed: boolean): boolean {
  const { when } = input;
  if (s.opened) {
    const isSure = s.keys.schedule === null && !s.stale;
    return !isSure && (when.mode === 'draft' || sameWhen(post, when));
  }
  if (s.stale || post.publishSummary === 'in_review') return true;
  return s.lost !== null && (changed || !repeatsLost(s, post, input));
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

function contentOf({ items, variants, destinations }: Post): string {
  const channels = destinations.map((d) => [
    [d.accountId, d.publishType, d.variant, d.sourceGroupId],
    [d.settings, d.deliveryMode, d.skipSignature],
  ]);
  return JSON.stringify([items, variants, channels]);
}

function hasContentOf(post: Post, before: Post): boolean {
  return contentOf(post) === contentOf(before);
}

// A way into the schedule is a version, one out of it too, and a move is both. Only a request in doubt can have taken
// them, so any other new version is someone else's.
function isOurs({ lost }: SaveSession, post: Post, before: Post): boolean {
  const out = isScheduled(before) ? 1 : 0;
  const back = post.publishSummary === 'draft' ? 0 : 1;
  const most = lost === null ? 0 : out + back;
  return post.version <= before.version + most && hasContentOf(post, before);
}

// A new post gets the content of the form again unless it surely has it. A draft gets it in any case, because a request
// that may still be running is refused by the newer version.
function settleNew(before: SavedDraft, post: Post): SavedDraft {
  const isKept = post.publishSummary !== 'draft' && hasContentOf(post, before.post);
  return { fingerprint: isKept ? before.fingerprint : '', post };
}

// The server refuses a request that was sent for an older version.
function mayStillRun({ lost }: SaveSession, post: Post, before: Post): boolean {
  return lost !== null && post.version === before.version;
}

// An opened post that someone else changed keeps the version it was opened on, so the server refuses to write over it.
function settleOpened(s: SaveSession, before: SavedDraft, post: Post): SavedDraft {
  const isDraft = post.publishSummary === 'draft';
  if (isOurs(s, post, before.post)) {
    const overdue = isDraft && mayStillRun(s, post, before.post);
    return { fingerprint: before.fingerprint, post, overdue };
  }
  const opened = { fingerprint: '', post: before.post };
  return isDraft ? { ...opened, fingerprint: before.fingerprint, theirs: post } : opened;
}

// Nothing is in doubt, so an opened post in review is saved as it would be without the read.
function isUntouched(s: SaveSession, post: Post, before: Post): boolean {
  if (!s.opened || s.lost !== null) return false;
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
  s.keys.schedule = null;
  s.draft = s.opened ? settleOpened(s, current, post) : settleNew(current, post);
  if (!mayStillRun(s, post, current.post)) s.lost = null;
  s.stale = s.draft.post !== post;
}
