import type { BoundRoute } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { bindChannelMetrics } from './channel-metrics.ts';
import { bindPostMetrics } from './post-metrics.ts';
import { bindSummary } from './summary/summary.ts';

export function analyticsRoutes(providers: ProviderRegistry): BoundRoute[] {
  return [bindPostMetrics(), bindChannelMetrics(providers), bindSummary()];
}
