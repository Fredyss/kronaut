import type { BoundRoute } from '../../base/http/request.ts';
import { bindChannelMetrics } from './channel-metrics.ts';
import { bindPostMetrics } from './post-metrics.ts';
import { bindSummary } from './summary/summary.ts';

export function analyticsRoutes(): BoundRoute[] {
  return [bindPostMetrics(), bindChannelMetrics(), bindSummary()];
}
