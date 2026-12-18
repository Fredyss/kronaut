import type { Check, PrState, Review, Thread } from './verdict.ts';

interface RawContext {
  readonly __typename: string;
  readonly name?: string;
  readonly status?: string;
  readonly conclusion?: string | null;
  readonly context?: string;
  readonly state?: string;
}

interface RawPr {
  readonly isDraft: boolean;
  readonly headRefOid: string;
  readonly mergeable: string;
  readonly commits: {
    readonly nodes: readonly {
      readonly commit: {
        readonly statusCheckRollup: { readonly contexts: { readonly nodes: RawContext[] } } | null;
      };
    }[];
  };
  readonly reviewThreads: {
    readonly nodes: readonly {
      readonly isResolved: boolean;
      readonly path: string;
      readonly line: number | null;
      readonly comments: { readonly nodes: readonly { readonly body: string }[] };
    }[];
  };
  readonly reviews: {
    readonly nodes: readonly {
      readonly commit: { readonly oid: string } | null;
      readonly body: string;
    }[];
  };
}

const PASSED = new Set(['SUCCESS', 'NEUTRAL', 'SKIPPED']);

function checkOf(raw: RawContext): Check {
  if (raw.__typename === 'CheckRun') {
    return {
      name: raw.name ?? 'check',
      done: raw.status === 'COMPLETED',
      passed: PASSED.has(raw.conclusion ?? ''),
    };
  }
  const state = raw.state ?? 'PENDING';
  return {
    name: raw.context ?? 'status',
    done: state !== 'PENDING' && state !== 'EXPECTED',
    passed: state === 'SUCCESS',
  };
}

function titleOf(body: string): string {
  const first = body.split('\n').find((line) => line.trim() !== '') ?? '';
  const plain = first.replaceAll('**', '').trim();
  return plain.length > 100 ? `${plain.slice(0, 99)}…` : plain;
}

export function parsePrState(json: unknown): PrState {
  const pr = (json as { data: { repository: { pullRequest: RawPr } } }).data.repository.pullRequest;
  const rollup = pr.commits.nodes[0]?.commit.statusCheckRollup ?? null;
  const threads: Thread[] = pr.reviewThreads.nodes.map((thread) => ({
    resolved: thread.isResolved,
    where: thread.line === null ? thread.path : `${thread.path}:${thread.line}`,
    title: titleOf(thread.comments.nodes[0]?.body ?? ''),
  }));
  const reviews: Review[] = pr.reviews.nodes.map((review) => ({
    commit: review.commit?.oid ?? null,
    body: review.body,
  }));
  return {
    draft: pr.isDraft,
    head: pr.headRefOid,
    mergeable: pr.mergeable,
    checks: rollup === null ? [] : rollup.contexts.nodes.map(checkOf),
    threads,
    reviews,
  };
}
