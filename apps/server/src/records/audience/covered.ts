import { type AudienceRead, type AudienceThread, toDate } from '@kronaut/core';

export interface StoredComment {
  readonly id: string;
  readonly parentId: string | null;
  readonly writtenAt: Date | null;
}

function oldestOf(threads: readonly AudienceThread[]): number {
  return Math.min(...threads.map((thread) => toDate(thread.writtenAt).getTime()));
}

// Which comments this read answers for. Of a read that was cut off, the oldest second may be cut in half.
export function coverageOf(read: AudienceRead) {
  const oldest = read.more ? oldestOf(read.threads) : Number.NEGATIVE_INFINITY;
  const whole = (writtenAt: Date | null): boolean =>
    read.stoppedBy === undefined && (!read.more || (writtenAt?.getTime() ?? oldest) > oldest);
  return {
    // Whether the comment and every reply under it came.
    thread: (thread: AudienceThread): boolean =>
      !thread.moreReplies && whole(toDate(thread.writtenAt)),
    comment: whole,
  };
}

// `seen` holds the ids this read showed, `cut` those among them whose replies didn't all come.
export function missingFrom(
  read: AudienceRead,
  stored: readonly StoredComment[],
  { seen, cut }: { readonly seen: ReadonlySet<string>; readonly cut: ReadonlySet<string> },
): string[] {
  const coverage = coverageOf(read);
  const byId = new Map(stored.map((comment) => [comment.id, comment]));
  const covered = ({ parentId, writtenAt }: StoredComment): boolean => {
    if (parentId === null) return coverage.comment(writtenAt);
    return !cut.has(parentId) && coverage.comment(byId.get(parentId)?.writtenAt ?? null);
  };
  return stored.filter((one) => !seen.has(one.id) && covered(one)).map(({ id }) => id);
}
