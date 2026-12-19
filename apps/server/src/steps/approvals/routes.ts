import type { BoundRoute } from '../../base/http/request.ts';
import { type DecideRouteDeps, decideRoutes } from './decide.ts';
import { listRoutes } from './list.ts';
import { withdrawRoutes } from './withdraw.ts';

export function approvalRoutes(deps: DecideRouteDeps): BoundRoute[] {
  return [...decideRoutes(deps), ...withdrawRoutes(deps), ...listRoutes(deps)];
}
