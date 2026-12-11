import { defineRoute } from '@kronaut/contract';
import * as z from 'zod';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import { OnboardingSchema, readProgress } from './progress.ts';

const onboardingRoute = defineRoute({
  id: 'onboarding.get',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/onboarding',
  auth: 'session',
  action: 'grants:manage',
  params: z.object({ workspaceId: z.string() }),
  response: OnboardingSchema,
  summary: "Read the workspace's first-run progress",
  description:
    'channel is true while the workspace has a channel that is not disconnected. apiKey is true while it has an API key that is neither revoked nor expired, or a live OAuth grant: one not revoked with a refresh token still usable. agentDraft is true once an API key or an OAuth grant ever created a post, even a deleted one. agentApproved is true once such a post has an approved approval request or a destination scheduled under a standing approval. agentPublished is true once a destination of such a post was published. Owners and admins only; session only.',
  tags: ['onboarding'],
});

export function onboardingRoutes(): BoundRoute[] {
  return [
    bindRoute(onboardingRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('grants:manage', { workspaceId });
      return { body: await ctx.tenant((trx) => readProgress(trx, workspaceId)) };
    }),
  ];
}
