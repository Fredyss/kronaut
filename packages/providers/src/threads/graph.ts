import type { PublishContext } from '@kronaut/core';
import { type ErrorFacts, fail, type GraphFailure, metaGraph } from '../_kit/meta-graph-call.ts';
import type { PublicRefusal } from '../_kit/public-refusal.ts';
import { GRAPH_ORIGIN, GRAPH_VERSION } from './oauth.ts';

const LINK_LIMIT_EXCEEDED = 'THREADS_API__LINK_LIMIT_EXCEEDED';

const unverifiedRate = (code: number): PublicRefusal => ({
  kind: 'rate_limited',
  code,
  basis: {
    kind: 'unverified',
    question: `pf:123 lists code ${code} for Pages: does it reach threads_publish?`,
  },
});

export const THREADS_PUBLISH_REFUSALS: readonly PublicRefusal[] = [
  {
    kind: 'rate_limited',
    status: 429,
    code: null,
    basis: {
      kind: 'unverified',
      question: 'pf:171 says the caps are enforced at threads_publish, with no code',
    },
  },
  ...[4, 17, 32, 613].map(unverifiedRate),
];

function classifyThreads(
  _ctx: PublishContext,
  { body, withDetail }: ErrorFacts,
): GraphFailure | undefined {
  if (body === undefined || !JSON.stringify(body).includes(LINK_LIMIT_EXCEEDED)) return undefined;
  return fail({ kind: 'permanent', code: 'too_many_links', ...withDetail });
}

export const graph = metaGraph({
  origin: GRAPH_ORIGIN,
  version: GRAPH_VERSION,
  classify: classifyThreads,
});
