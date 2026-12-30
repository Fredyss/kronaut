const POLL_MS = 5000;
const DUE_SOON_MS = 10 * 60 * 1000;
const COVER_MS = 60 * 1000;
const MAX_WAIT_MS = 60 * 60 * 1000;
export const BUSY: ReadonlySet<string> = new Set(['publishing', 'verifying', 'retry_wait']);

export interface Pollable {
  readonly publishSummary: string;
  readonly destinations: readonly {
    readonly state: string;
    readonly scheduledAt: string | null;
    readonly nextPartAt: string | null;
    readonly coverResult: { readonly state: string } | null;
  }[];
}

function partsDelay(post: Pollable, now: number): number | false {
  if (post.publishSummary !== 'scheduled' && post.publishSummary !== 'in_progress') return false;
  let delay = Number.POSITIVE_INFINITY;
  for (const d of post.destinations) {
    if (BUSY.has(d.state) && d.nextPartAt == null) return POLL_MS;
    const due = d.nextPartAt ?? (d.state === 'scheduled' ? d.scheduledAt : null);
    if (due === null) continue;
    delay = Math.min(delay, Date.parse(due) - DUE_SOON_MS - now);
  }
  if (delay === Number.POSITIVE_INFINITY) return false;
  return Math.min(Math.max(delay, POLL_MS), MAX_WAIT_MS);
}

export function pollDelay(post: Pollable | undefined, now: number): number | false {
  if (post === undefined) return false;
  const delay = partsDelay(post, now);
  if (!post.destinations.some((d) => d.coverResult?.state === 'waiting')) return delay;
  return delay === false ? COVER_MS : Math.min(delay, COVER_MS);
}
