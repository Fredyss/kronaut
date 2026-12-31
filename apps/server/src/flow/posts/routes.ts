import type { BoundRoute } from '../../base/http/request.ts';
import type { DraftRouteDeps, MediaPreviews } from './deps.ts';
import { createRoutes } from './draft/create.ts';
import { deleteRoutes } from './draft/delete.ts';
import { duplicateRoutes } from './draft/duplicate.ts';
import { updateRoutes } from './draft/update.ts';
import { getRoutes } from './read/get.ts';
import { listRoutes } from './read/list.ts';
import { approvalRequestRoutes } from './schedule/approval-request.ts';
import { cancelRoutes } from './schedule/cancel.ts';
import { preflightRoutes } from './schedule/preflight-route.ts';
import { rescheduleRoutes } from './schedule/reschedule.ts';
import { scheduleRoutes } from './schedule/schedule-routes.ts';
import { unscheduleRoutes } from './schedule/unschedule.ts';

export function postRoutes(
  deps: DraftRouteDeps & { readonly previews: MediaPreviews },
): BoundRoute[] {
  return [
    ...createRoutes(deps),
    ...getRoutes(),
    ...listRoutes(deps.previews),
    ...updateRoutes(deps),
    ...scheduleRoutes(deps),
    ...unscheduleRoutes(),
    ...rescheduleRoutes(deps),
    ...cancelRoutes(),
    ...deleteRoutes(),
    ...duplicateRoutes(deps),
    ...approvalRequestRoutes(deps),
    ...preflightRoutes(deps),
  ];
}
