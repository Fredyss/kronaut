import type { BoundRoute } from '../../base/http/request.ts';
import type { PostRouteDeps } from '../../flow/posts/deps.ts';
import { destinationCancelRoutes } from './cancel.ts';
import { markPublishedRoutes } from './mark-published.ts';
import { needsActionRoutes } from './needs-action.ts';
import { returnToDraftRoutes } from './return-to-draft.ts';
import { sendAgainRoutes } from './send-again.ts';
import { stopCoverRoutes } from './stop-cover.ts';

export function destinationRoutes(deps: PostRouteDeps): BoundRoute[] {
  return [
    ...needsActionRoutes(),
    ...markPublishedRoutes(deps),
    ...stopCoverRoutes(),
    ...sendAgainRoutes(deps),
    ...destinationCancelRoutes(),
    ...returnToDraftRoutes(deps),
  ];
}
