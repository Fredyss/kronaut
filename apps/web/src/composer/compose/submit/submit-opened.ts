import { postsGet, postsTagsReplace, postsUnschedule } from '@kronaut/sdk';
import { Temporal } from 'temporal-polyfill';
import { errorCode } from '../../../base/api/errors.ts';
import { idempotency, keyFor } from '../../../base/api/idempotency.ts';
import type { Post } from '../../../records/posts/queries.ts';
import { needsApproval } from '../../../records/posts/refusal.ts';
import { reschedulePost } from '../../../records/posts/reschedule.ts';
import { consentBody } from './consent-body.ts';
import type { ComposeInput, ComposeWhen, ScheduleWhen, Submitter } from './submit.ts';
import { SubmitError, type SubmitStep, type SubmitTarget } from './submit-error.ts';

type Targets = readonly SubmitTarget[];

export function isScheduled(post: Post): boolean {
  return post.destinations.some((destination) => destination.state === 'scheduled');
}

export async function unschedule(s: Submitter, post: Post, accounts: Targets): Promise<Post> {
  const body = { expectedVersion: post.version };
  s.unschedule = keyFor(s.unschedule, JSON.stringify({ postId: post.id, body }));
  try {
    const { data } = await postsUnschedule({
      client: s.client,
      path: { workspaceId: s.workspaceId, postId: post.id },
      body,
      headers: idempotency(s.unschedule),
    });
    s.unschedule = null;
    s.unscheduled = true;
    return data;
  } catch (error) {
    throw new SubmitError('unschedule', error, accounts);
  }
}

export async function refresh(s: Submitter, post: Post): Promise<Post> {
  const { data } = await postsGet({
    client: s.client,
    path: { workspaceId: s.workspaceId, postId: post.id },
  });
  s.stale = false;
  return data;
}

// Ending a standing approval voids its scheduled destinations without a new post version, so the
// opened copy still looks scheduled and its unschedule or reschedule meets a conflict.
export async function adoptVoided(s: Submitter, error: unknown): Promise<boolean> {
  const current = s.draft;
  if (!s.opened || current === null || !isScheduled(current.post)) return false;
  if (!(error instanceof SubmitError) || errorCode(error.cause) !== 'conflict') return false;
  const fresh = await refresh(s, current.post).catch(() => null);
  if (fresh === null || fresh.version !== current.post.version || isScheduled(fresh)) return false;
  if (!voided(current.post, fresh)) return false;
  current.post = fresh;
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

function tagStep(s: Submitter, when: ComposeWhen): SubmitStep {
  if (s.opened) return 'tags_opened';
  return when.mode === 'draft' ? 'tags' : 'tags_unscheduled';
}

// Compared with what the form last knew, not post.tags: tags don't bump the version, so someone
// else's change would otherwise look like one to undo. They can run between any two other steps.
export async function saveTags(
  s: Submitter,
  post: Post,
  { tags: tagIds, when }: ComposeInput,
  accounts: Targets,
): Promise<Post> {
  const known = new Set(s.savedTags);
  if (known.size === tagIds.length && tagIds.every((id) => known.has(id))) return post;
  const body = { tagIds: [...tagIds] };
  s.tags = keyFor(s.tags, JSON.stringify({ postId: post.id, body }));
  try {
    const { data } = await postsTagsReplace({
      client: s.client,
      path: { workspaceId: s.workspaceId, postId: post.id },
      body,
      headers: idempotency(s.tags),
    });
    s.tags = null;
    s.savedTags = tagIds;
    const saved = { ...post, tags: data.tags };
    if (s.draft !== null) s.draft.post = saved;
    return saved;
  } catch (error) {
    throw new SubmitError(tagStep(s, when), error, accounts);
  }
}

function toMinute(local: string): string {
  return Temporal.PlainDateTime.from(local).toString({ smallestUnit: 'minute' });
}

function sameWhen(post: Post, when: ScheduleWhen): boolean {
  if (when.mode === 'asap') return post.scheduleMode === 'asap';
  if (when.mode === 'queue') return post.scheduleMode === 'local_per_destination';
  if (post.scheduleMode !== 'instant' || post.scheduleLocal === null) return false;
  const sameTime = toMinute(post.scheduleLocal) === toMinute(when.scheduleLocal);
  return sameTime && post.scheduleTz === when.scheduleTz;
}

export function keepsSlot(post: Post, mode: ComposeWhen['mode']): boolean {
  if ((mode !== 'asap' && mode !== 'queue') || !isScheduled(post)) return false;
  return sameWhen(post, { mode });
}

// A schedule that timed out may have committed, so the opened copy can't say the post isn't scheduled.
export async function settlePending(
  s: Submitter,
  when: ComposeWhen,
  accounts: Targets,
): Promise<void> {
  const current = s.draft;
  if (!s.opened || current === null || s.schedule === null) return;
  if (when.mode !== 'draft' && !sameWhen(current.post, when)) return;
  try {
    current.post = await refresh(s, current.post);
    s.schedule = null;
  } catch (error) {
    throw new SubmitError('unschedule', error, accounts);
  }
}

interface Move {
  readonly when: Extract<ScheduleWhen, { mode: 'instant' }>;
  readonly consent: ComposeInput['consent'];
}

async function reschedule(s: Submitter, post: Post, move: Move, accounts: Targets): Promise<Post> {
  const { scheduleLocal, scheduleTz } = move.when;
  const target = { scheduleLocal, scheduleTz };
  const { consent } = consentBody(post, move.consent, 'scheduled');
  const body = {
    expectedVersion: post.version,
    ...target,
    ...(consent === undefined ? {} : { consent }),
  };
  s.schedule = keyFor(s.schedule, JSON.stringify({ postId: post.id, reschedule: body }));
  try {
    const write = {
      client: s.client,
      workspaceId: s.workspaceId,
      post,
      target,
      key: s.schedule.key,
    };
    const data = await reschedulePost({
      ...write,
      ...(consent === undefined ? {} : { consent }),
      attempts: 1,
    });
    s.schedule = null;
    return data;
  } catch (error) {
    if (needsApproval(error)) s.refusedMove = scheduleLocal;
    throw new SubmitError('schedule', error, accounts);
  }
}

export async function moveOpened(
  s: Submitter,
  { when, request, consent }: ComposeInput,
  fingerprint: string,
  accounts: Targets,
): Promise<Post | null> {
  const current = s.draft;
  if (!s.opened || current === null || when.mode === 'draft') return null;
  if (current.fingerprint !== fingerprint || !isScheduled(current.post)) return null;
  const repicked = consentBody(current.post, consent, 'scheduled').consent !== undefined;
  if (sameWhen(current.post, when) && !(repicked && when.mode === 'instant')) return current.post;
  if (when.mode !== 'instant') return null;
  if (request !== null && s.refusedMove === when.scheduleLocal) return null;
  current.post = await reschedule(s, current.post, { when, consent }, accounts);
  return current.post;
}
