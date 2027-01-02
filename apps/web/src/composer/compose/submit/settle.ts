import type { Post } from '../../../records/posts/queries.ts';
import type { ComposeInput } from './compose-input.ts';
import { finishFingerprint } from './finish.ts';
import { refresh, type SaveSession } from './save-session.ts';
import { EarlierTryError, SubmitError, type SubmitTarget } from './submit-error.ts';
import { isScheduled, sameWhen } from './submit-opened.ts';

type Draft = NonNullable<SaveSession['draft']>;

// Sent again under its key, the same request answers what the lost one did.
function repeatsLost(s: SaveSession, post: Post, { when, ...input }: ComposeInput): boolean {
  if (when.mode === 'draft') return false;
  return s.lost?.fingerprint === finishFingerprint(post, { ...input, when });
}

function mustRead(s: SaveSession, post: Post, input: ComposeInput, changed: boolean): boolean {
  const { when } = input;
  if (s.opened) {
    return s.keys.schedule !== null && (when.mode === 'draft' || sameWhen(post, when));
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

// An edit is a version of its own, a schedule takes one and a move two. So a scheduled post this close to the copy here
// still has its content, while a draft that was a draft before and has a newer version was edited.
function hasContentOf({ version, publishSummary }: Post, before: Post): boolean {
  if (publishSummary === 'draft' && !isScheduled(before)) return version === before.version;
  return version <= before.version + (isScheduled(before) ? 2 : 1);
}

// A new post gets the content of the form again unless it surely has it. A draft gets it in any case, because a request
// that may still be running is refused by the newer version.
function settleNew(before: Draft, post: Post): Draft {
  const isKept = post.publishSummary !== 'draft' && hasContentOf(post, before.post);
  return { fingerprint: isKept ? before.fingerprint : '', post };
}

// An opened post that someone else changed keeps the version it was opened on, so the server refuses to write over it. An
// edit drops canceled channels, so a post that has one isn't written again only for a request that may still be running.
function settleOpened(s: SaveSession, before: Draft, post: Post): Draft {
  const isDraft = post.publishSummary === 'draft';
  if (!hasContentOf(post, before.post)) {
    return { fingerprint: isDraft ? before.fingerprint : '', post: before.post };
  }
  const hasCanceled = post.destinations.some(({ state }) => state === 'canceled');
  const mayStillRun = isDraft && s.lost !== null && !hasCanceled;
  return { fingerprint: mayStillRun ? '' : before.fingerprint, post };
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
  const { stale } = s;
  const post = await refresh(s, current.post).catch((error: unknown) => {
    throw new SubmitError('unschedule', error, accounts);
  });
  if ((!s.opened || s.lost !== null) && !canChange(s, post, changed)) {
    s.stale = stale;
    throw new SubmitError('schedule', new EarlierTryError(post.id), accounts);
  }
  s.keys.schedule = null;
  if (post.version > current.post.version) s.lost = null;
  if (post.publishSummary !== 'draft') s.unscheduled = false;
  s.draft = s.opened ? settleOpened(s, current, post) : settleNew(current, post);
}
