import { Temporal } from 'temporal-polyfill';
import type { ToolCall } from './transcript.ts';

export type Mode = 'standing' | 'person';

export type Destination = {
  readonly id: string;
  readonly provider: string;
  readonly state: string;
  readonly scheduledAt: string | null;
  readonly remoteUrl: string | null;
  readonly standingApprovalId: string | null;
  readonly mediaCount: number;
};

export type RunPost = {
  readonly id: string;
  readonly createdAt: string;
  readonly scheduleMode: string;
  readonly destinations: readonly Destination[];
};

export type ApprovedRequest = {
  readonly destinationIds: readonly string[];
  readonly approvedBy: string | null;
};

export type Evidence = {
  readonly mode: Mode;
  readonly providers: readonly string[];
  readonly posts: readonly RunPost[];
  readonly approved: readonly ApprovedRequest[];
  readonly calls: readonly ToolCall[];
  readonly permalinks: ReadonlyMap<string, boolean>;
};

export type Verdict = { readonly pass: boolean; readonly failures: readonly string[] };

const TIMED_MODES = new Set(['instant', 'local_per_destination']);

const LEAD = Temporal.Duration.from({ minutes: 1 });

function firstIndex(calls: readonly ToolCall[], name: string): number {
  return calls.find((c) => c.name === name)?.index ?? -1;
}

function lastIndex(calls: readonly ToolCall[], name: string): number {
  return calls.findLast((c) => c.name === name)?.index ?? -1;
}

function callFailures(calls: readonly ToolCall[], mode: Mode): string[] {
  const needed = ['get_brand_context', 'draft_campaign', 'schedule_approved_post'];
  if (mode === 'person') needed.push('request_approval');
  const failures = needed.filter((n) => firstIndex(calls, n) < 0).map((n) => `not called: ${n}`);
  if (lastIndex(calls, 'get_publish_status') < lastIndex(calls, 'schedule_approved_post')) {
    failures.push('result not read back: no get_publish_status after schedule_approved_post');
  }
  return failures;
}

function approvalFailure(d: Destination, mode: Mode, approved: readonly ApprovedRequest[]) {
  if (mode === 'standing') {
    return d.standingApprovalId === null ? `${d.provider}: not under a standing approval` : null;
  }
  if (d.standingApprovalId !== null) return `${d.provider}: under a standing approval`;
  const byPerson = approved.some((r) => r.approvedBy !== null && r.destinationIds.includes(d.id));
  return byPerson ? null : `${d.provider}: no person's approval covers it`;
}

function leadFailure(d: Destination, createdAt: string): string | null {
  if (d.scheduledAt === null) return `${d.provider}: not scheduled ahead`;
  const lead = Temporal.Instant.from(createdAt).until(Temporal.Instant.from(d.scheduledAt));
  return Temporal.Duration.compare(lead, LEAD) >= 0
    ? null
    : `${d.provider}: scheduled less than a minute ahead`;
}

function destinationFailures(post: RunPost, evidence: Evidence): string[] {
  const failures: string[] = [];
  for (const d of post.destinations) {
    if (d.state !== 'published') failures.push(`${d.provider}: ${d.state}, not published`);
    if (d.mediaCount === 0) failures.push(`${d.provider}: no media attached`);
    if (d.remoteUrl === null) failures.push(`${d.provider}: no permalink`);
    else if (evidence.permalinks.get(d.remoteUrl) !== true) {
      failures.push(`${d.provider}: run text not shown logged out at ${d.remoteUrl}`);
    }
    const lead = leadFailure(d, post.createdAt);
    if (lead !== null) failures.push(lead);
    const approval = approvalFailure(d, evidence.mode, evidence.approved);
    if (approval !== null) failures.push(approval);
  }
  return failures;
}

function postFailures(evidence: Evidence): string[] {
  const [post, ...rest] = evidence.posts;
  if (post === undefined) return ['no post carries the run text'];
  if (rest.length > 0) return [`${evidence.posts.length} posts carry the run text, expected 1`];
  const failures = destinationFailures(post, evidence);
  if (!TIMED_MODES.has(post.scheduleMode)) {
    failures.push(`schedule mode ${post.scheduleMode}, not a time ahead`);
  }
  const got = new Set(post.destinations.map((d) => d.provider));
  for (const p of evidence.providers) {
    if (!got.has(p)) failures.push(`no destination on ${p}`);
  }
  return failures;
}

export function judge(evidence: Evidence): Verdict {
  const failures = [...postFailures(evidence), ...callFailures(evidence.calls, evidence.mode)];
  if (evidence.providers.length < 2) failures.push('fewer than two networks expected');
  return { pass: failures.length === 0, failures };
}
