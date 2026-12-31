import type { Client } from '@kronaut/sdk';
import { toast } from '@kronaut/ui';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { Temporal } from 'temporal-polyfill';
import { useApiClient } from '../../base/api/client.ts';
import { detailCodes } from '../../base/api/errors.ts';
import { sendKeyed, useWriteKeys, type WriteKey } from '../../base/api/write-key.ts';
import { m } from '../../base/locale/i18n.ts';
import { knownIssue } from '../../composer/compose/issues.ts';
import { m as calendarText } from '../../i18n/calendar.ts';
import { editableBy, SCHEDULE_ROLES } from '../../records/posts/permissions.ts';
import { BUSY } from '../../records/posts/poll-delay.ts';
import {
  type Post,
  type PostList,
  type PostSummary,
  postsKey,
} from '../../records/posts/queries.ts';
import { postRefusal } from '../../records/posts/refusal.ts';
import { rescheduleBody, reschedulePost } from '../../records/posts/reschedule.ts';
import { type Covered, coveredBy } from '../../records/standing-approvals/covered.ts';
import { currentInstant, today } from './time.ts';

const ATTEMPTS = 2;

export interface MovablePost extends PostSummary {
  readonly scheduleMode: 'instant';
  readonly scheduleLocal: string;
  readonly scheduleTz: string;
}

export interface Target {
  readonly scheduleLocal: string;
  readonly scheduleTz: string;
}

export interface Moved {
  readonly id: number;
  readonly post: PostSummary;
  readonly back: Target;
  readonly at: string;
  readonly covered: readonly Covered[];
}

export function movableBy(role: string, post: PostSummary): post is MovablePost {
  return (
    SCHEDULE_ROLES.has(role) &&
    post.scheduleMode === 'instant' &&
    post.scheduleLocal !== null &&
    post.scheduleTz !== null &&
    post.destinations.some((d) => d.state === 'scheduled') &&
    !post.destinations.some((d) => d.state === 'scheduled' && d.publishedAt !== null) &&
    !post.destinations.some((d) => BUSY.has(d.state))
  );
}

interface Placed {
  readonly post: PostSummary;
  readonly destinations: readonly PostSummary['destinations'][number][];
  readonly at: string;
}

// The post's own time can be the one asked for another channel, so a card moves from the time it stands at.
export function movable(role: string, { post, destinations, at }: Placed): MovablePost | null {
  if (!movableBy(role, post) || !destinations.some((d) => d.state === 'scheduled')) return null;
  const shown = Temporal.Instant.from(at);
  if (shown.equals(instantOf(post))) return post;
  const local = shown.toZonedDateTimeISO(post.scheduleTz).toPlainDateTime().toString();
  return { ...post, scheduleLocal: local };
}

export function dayDelta(from: string, to: string): number {
  return Temporal.PlainDate.from(from).until(Temporal.PlainDate.from(to)).days;
}

export function movedLocal(post: Target, days: number): string {
  return Temporal.PlainDateTime.from(post.scheduleLocal).add({ days }).toString();
}

export function canLand(post: Target, days: number): boolean {
  if (days === 0) return false;
  const date = Temporal.PlainDateTime.from(movedLocal(post, days)).toPlainDate();
  return Temporal.PlainDate.compare(date, today(post.scheduleTz)) >= 0;
}

export function slotLocal(post: Target, at: string, slot: string, timeZone: string): string | null {
  const shown = Temporal.Instant.from(at).toZonedDateTimeISO(timeZone).toPlainTime();
  const zoned = Temporal.PlainDate.from(slot.slice(0, 10))
    .toPlainDateTime(shown.with({ hour: Number(slot.slice(11)) }))
    .toZonedDateTime(timeZone);
  const local = zoned.withTimeZone(post.scheduleTz).toPlainDateTime();
  if (
    Temporal.PlainDateTime.compare(local, Temporal.PlainDateTime.from(post.scheduleLocal)) === 0
  ) {
    return null;
  }
  const upcoming = Temporal.Instant.compare(zoned.toInstant(), currentInstant()) > 0;
  return upcoming ? local.toString() : null;
}

export function instantOf(target: Target): string {
  return Temporal.PlainDateTime.from(target.scheduleLocal)
    .toZonedDateTime(target.scheduleTz)
    .toInstant()
    .toString();
}

function shifted(post: PostSummary, target: Target): PostSummary {
  const at = new Date(instantOf(target)).toISOString();
  return {
    ...post,
    scheduleLocal: target.scheduleLocal,
    scheduleTz: target.scheduleTz,
    destinations: post.destinations.map((d) =>
      d.state === 'scheduled' ? { ...d, scheduledAt: at } : d,
    ),
  };
}

function merged(post: PostSummary, server: Post): PostSummary {
  const byId = new Map(server.destinations.map((d) => [d.id, d]));
  return {
    ...post,
    version: server.version,
    title: server.title,
    publishSummary: server.publishSummary,
    scheduleMode: server.scheduleMode,
    scheduleLocal: server.scheduleLocal,
    scheduleTz: server.scheduleTz,
    updatedAt: server.updatedAt,
    destinations: post.destinations.map((d) => {
      const next = byId.get(d.id);
      return next === undefined
        ? d
        : {
            ...d,
            state: next.state,
            scheduledAt: next.scheduledAt,
            publishedAt: next.publishedAt,
            remoteUrl: next.remoteUrl,
            lastErrorCode: next.lastErrorCode,
            standingApprovalId: next.standingApprovalId,
          };
    }),
  };
}

function rangeKey(workspaceId: string) {
  return [...postsKey(workspaceId), 'range'] as const;
}

function replace(
  queryClient: QueryClient,
  workspaceId: string,
  postId: string,
  update: (post: PostSummary) => PostSummary,
): void {
  queryClient.setQueriesData<PostList>({ queryKey: rangeKey(workspaceId) }, (list) =>
    list === undefined
      ? list
      : { ...list, items: list.items.map((item) => (item.id === postId ? update(item) : item)) },
  );
}

function reschedule(
  client: Client,
  key: WriteKey,
  { workspaceId, post, target }: { workspaceId: string; post: PostSummary; target: Target },
) {
  const body = rescheduleBody({ post, target });
  const path = { workspaceId, postId: post.id };
  return sendKeyed(key, { path, body }, ({ headers }) =>
    reschedulePost({ client, workspaceId, postId: post.id, body, headers, attempts: ATTEMPTS }),
  );
}

// Beside a channel that is live or has failed, a scheduled one can be moved, but the post has no "Edit".
function moveIssue(code: string | undefined, editable: boolean): string | null {
  return code === 'media_damaged' && !editable ? m.post_media_damaged() : knownIssue(code);
}

function moveError(error: unknown, editable: boolean): string {
  switch (postRefusal(error)) {
    case 'in_past':
      return calendarText.calendar_move_in_past();
    case 'outside_approved_schedule':
      return calendarText.calendar_move_reapproval();
    case 'duplicate_risk':
      return calendarText.calendar_move_duplicate();
    case 'version_conflict':
      return calendarText.calendar_move_changed();
    case 'approval_required':
      return calendarText.calendar_move_approval();
    case 'conflict':
      return calendarText.calendar_move_unavailable();
    default:
      return moveIssue(detailCodes(error)[0], editable) ?? calendarText.calendar_move_failed();
  }
}

export function useMove(workspaceId: string, role: string) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const [moved, setMoved] = useState<Moved | null>(null);
  const sequence = useRef(0);
  const keyFor = useWriteKeys('create');

  const send = useCallback(
    async (
      post: PostSummary,
      target: Target,
      options: { readonly back: Target | null; onSettled?(moved: PostSummary | null): void },
    ) => {
      setMoved(null);
      const covered = coveredBy(post.destinations.filter((d) => d.state === 'scheduled'));
      setPending((current) => new Set(current).add(post.id));
      await queryClient.cancelQueries({ queryKey: rangeKey(workspaceId) });
      const snapshot = queryClient.getQueriesData<PostList>({ queryKey: rangeKey(workspaceId) });
      replace(queryClient, workspaceId, post.id, (item) => shifted(item, target));
      let result: PostSummary | null = null;
      try {
        const key = keyFor(post.id);
        const server = await reschedule(client, key, { workspaceId, post, target });
        result = merged(shifted(post, target), server);
        replace(queryClient, workspaceId, post.id, (item) => merged(item, server));
        if (options.back !== null) {
          sequence.current += 1;
          setMoved({
            id: sequence.current,
            post: result,
            back: options.back,
            at: instantOf(target),
            covered,
          });
        }
      } catch (error) {
        for (const [key, data] of snapshot) queryClient.setQueryData(key, data);
        toast(moveError(error, editableBy(role, post)), 'destructive');
      } finally {
        setPending((current) => {
          const next = new Set(current);
          next.delete(post.id);
          return next;
        });
        void queryClient.invalidateQueries({ queryKey: postsKey(workspaceId) });
        options.onSettled?.(result);
      }
    },
    [client, keyFor, queryClient, role, workspaceId],
  );

  const undo = useCallback(
    (notice: Moved) => send(notice.post, notice.back, { back: null }),
    [send],
  );

  const dismiss = useCallback(() => setMoved(null), []);

  return { pending, moved, send, undo, dismiss };
}
