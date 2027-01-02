import { postsTagsReplace, postsUnschedule } from '@kronaut/sdk';
import { Temporal } from 'temporal-polyfill';
import { errorCode } from '../../../base/api/errors.ts';
import { idempotency } from '../../../base/api/idempotency.ts';
import type { Post } from '../../../records/posts/queries.ts';
import { needsApproval } from '../../../records/posts/refusal.ts';
import { rescheduleBody, reschedulePost } from '../../../records/posts/reschedule.ts';
import type { ComposeInput, ComposeWhen, ScheduleWhen } from './compose-input.ts';
import { consentBody } from './consent-body.ts';
import { keyedWrite, MAKES_DRAFT, refresh, type SaveSession } from './save-session.ts';
import { SubmitError, type SubmitStep, type SubmitTarget, savedTargets } from './submit-error.ts';

type Targets = readonly SubmitTarget[];

export function isScheduled(post: Post): boolean {
  return post.destinations.some((destination) => destination.state === 'scheduled');
}

export async function unschedule(s: SaveSession, post: Post, accounts: Targets): Promise<Post> {
  const body = { expectedVersion: post.version };
  const path = { workspaceId: s.workspaceId, postId: post.id };
  try {
    const data = await keyedWrite(
      s,
      {
        slot: 'unschedule',
        fingerprint: JSON.stringify({ postId: post.id, body }),
        makes: MAKES_DRAFT,
      },
      async (keyed) => {
        const headers = idempotency(keyed);
        return (await postsUnschedule({ client: s.client, path, body, headers })).data;
      },
    );
    s.unscheduled = true;
    return data;
  } catch (error) {
    throw new SubmitError('unschedule', error, accounts);
  }
}

// Ending a standing approval voids its scheduled destinations without a new post version, so the
// opened copy still looks scheduled and its unschedule or reschedule meets a conflict.
export async function adoptVoided(s: SaveSession, error: unknown): Promise<boolean> {
  const current = s.draft;
  if (!s.opened || current === null || !isScheduled(current.post)) return false;
  if (!(error instanceof SubmitError) || errorCode(error.cause) !== 'conflict') return false;
  const fresh = await refresh(s, current.post).catch(() => null);
  if (fresh === null || fresh.version !== current.post.version || isScheduled(fresh)) return false;
  if (!voided(current.post, fresh)) return false;
  current.post = fresh;
  s.stale = false;
  s.unscheduled = true;
  return true;
}

function voided(before: Post, after: Post): boolean {
  return before.destinations.every((was) => {
    if (was.state !== 'scheduled') return true;
    const now = after.destinations.find((destination) => destination.id === was.id);
    return now?.state === 'draft' && now.stateReason === 'approval_voided';
  });
}

function tagStep(s: SaveSession, post: Post, when: ComposeWhen): SubmitStep {
  if (s.opened || s.lost.length > 0 || isScheduled(post)) return 'tags_opened';
  return when.mode === 'draft' ? 'tags' : 'tags_unscheduled';
}

// Compared with what the form last knew, not post.tags: tags don't bump the version, so someone
// else's change would otherwise look like one to undo. They can run between any two other steps.
export async function saveTags(
  s: SaveSession,
  post: Post,
  { tags: tagIds, when }: ComposeInput,
  accounts: Targets,
): Promise<Post> {
  const known = new Set(s.savedTags);
  const isSaved = known.size === tagIds.length && tagIds.every((id) => known.has(id));
  if (s.savedTags !== null && isSaved) return post;
  const body = { tagIds: [...tagIds] };
  const path = { workspaceId: s.workspaceId, postId: post.id };
  try {
    const data = await keyedWrite(
      s,
      { slot: 'tags', fingerprint: JSON.stringify({ postId: post.id, body }) },
      async (keyed) => {
        const headers = idempotency(keyed);
        return (await postsTagsReplace({ client: s.client, path, body, headers })).data;
      },
    );
    s.savedTags = tagIds;
    const saved = { ...post, tags: data.tags };
    if (s.draft !== null) s.draft.post = saved;
    if (s.draft?.theirs !== undefined) s.draft.theirs = { ...s.draft.theirs, tags: data.tags };
    return saved;
  } catch (error) {
    throw new SubmitError(tagStep(s, post, when), error, accounts);
  }
}

// The server moves a time that a clock change skips, so the post holds another one than the form.
function toMinute(local: string, tz: string): string {
  const exists = Temporal.PlainDateTime.from(local).toZonedDateTime(tz).toPlainDateTime();
  return exists.toString({ smallestUnit: 'minute' });
}

export function sameWhen(post: Post, when: ScheduleWhen): boolean {
  if (when.mode === 'asap') return post.scheduleMode === 'asap';
  if (when.mode === 'queue') return post.scheduleMode === 'local_per_destination';
  if (post.scheduleMode !== 'instant' || post.scheduleLocal === null) return false;
  const { scheduleLocal, scheduleTz } = when;
  if (post.scheduleTz !== scheduleTz) return false;
  return toMinute(post.scheduleLocal, scheduleTz) === toMinute(scheduleLocal, scheduleTz);
}

export function keepsSlot(post: Post, mode: ComposeWhen['mode']): boolean {
  if ((mode !== 'asap' && mode !== 'queue') || !isScheduled(post)) return false;
  return sameWhen(post, { mode });
}

interface Move {
  readonly when: Extract<ScheduleWhen, { mode: 'instant' }>;
  readonly input: ComposeInput;
}

async function reschedule(s: SaveSession, post: Post, move: Move): Promise<Post> {
  const { scheduleLocal, scheduleTz } = move.when;
  const target = { scheduleLocal, scheduleTz };
  const { consent } = consentBody(post, move.input.consent, 'scheduled');
  const { acknowledgeDuplicate } = move.input;
  const body = rescheduleBody({ post, target, consent, acknowledgeDuplicate });
  const write = { client: s.client, workspaceId: s.workspaceId, postId: post.id, body };
  try {
    return await keyedWrite(
      s,
      {
        slot: 'schedule',
        fingerprint: JSON.stringify({ postId: post.id, reschedule: body }),
        makes: { versions: 2, is: (moved) => isScheduled(moved) && sameWhen(moved, move.when) },
      },
      (keyed) => reschedulePost({ ...write, headers: idempotency(keyed), attempts: 1 }),
    );
  } catch (error) {
    if (needsApproval(error)) s.refusedMove = scheduleLocal;
    throw new SubmitError('schedule', error, savedTargets(post));
  }
}

// An opened post without a fixed time can't be given a new consent by a move, so it stays as it is.
function isAsChosen(s: SaveSession, post: Post, when: ScheduleWhen, input: ComposeInput): boolean {
  if (s.lost.length > 0 || !sameWhen(post, when)) return false;
  if (when.mode !== 'instant' && s.opened) return true;
  if (when.mode === 'instant' && when.repeat !== undefined) return false;
  return consentBody(post, input.consent, 'scheduled').consent === undefined;
}

export async function moveScheduled(
  s: SaveSession,
  input: ComposeInput,
  fingerprint: string,
): Promise<Post | null> {
  const { when, request } = input;
  const current = s.draft;
  if (current === null || current.theirs !== undefined || when.mode === 'draft') return null;
  if (current.fingerprint !== fingerprint || !isScheduled(current.post)) return null;
  if (isAsChosen(s, current.post, when, input)) return current.post;
  if (when.mode !== 'instant' || when.repeat !== undefined) return null;
  if (request !== null && s.refusedMove === when.scheduleLocal) return null;
  current.post = await reschedule(s, current.post, { when, input });
  return current.post;
}
