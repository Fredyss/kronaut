import { sql } from 'kysely';

// Here the network itself has answered, so an earlier unclear answer no longer counts.
const LAST_WORD = [
  'not_allowed',
  'picture_refused',
  'video_failed',
  'video_rejected',
  'video_gone',
] as const;
const UNCLEAR = ['restored'] as const;
const STOPPED = ['person', 'post_deleted'] as const;
const NOT_SET = [
  'time_up',
  'tries_used',
  'file_changed',
  'video_unknown',
  'workspace_closed',
  'right_ended',
] as const;

export const COVER_ENDS = [...LAST_WORD, ...UNCLEAR, ...STOPPED, ...NOT_SET] as const;
export type VideoCoverEnd = (typeof COVER_ENDS)[number];

const among = (list: readonly string[], end: string) => list.includes(end);

function stateAtEnd(end: VideoCoverEnd, doubt: boolean): 'not_set' | 'unclear' | 'stopped' {
  if (among(STOPPED, end)) return 'stopped';
  if (among(UNCLEAR, end)) return 'unclear';
  return doubt && !among(LAST_WORD, end) ? 'unclear' : 'not_set';
}

// What the network says about the video or the picture counts more than a right that ended during the same try.
export function endAfterTry(
  asked: VideoCoverEnd | null,
  answered: VideoCoverEnd | null,
): VideoCoverEnd | null {
  if (asked === null || answered === null) return asked ?? answered;
  return among(LAST_WORD, answered) && !among(STOPPED, asked) ? answered : asked;
}

// What a waiting cover looks like once it ended without being set.
export function ended(end: VideoCoverEnd, doubt: boolean) {
  return {
    state: stateAtEnd(end, doubt),
    reason: end,
    try_id: null,
    try_at: null,
    ends_as: null,
    settled_at: sql<Date>`now()`,
  };
}
