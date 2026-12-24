import { defineRoute } from '@kronaut/contract';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import type { BrokerClient } from '../../base/broker/client.ts';
import { pathId } from '../../base/http/params.ts';
import { type BoundRoute, bindRoute } from '../../base/http/request.ts';
import type { ProviderRegistry } from '../../base/providers/providers.ts';
import { requireSession } from '../../identity/auth/events.ts';
import type { CronTask } from '../../infrastructure/jobs/cron-tasks.ts';
import { BrokerStatusSchema, brokerStatus } from './broker-status.ts';
import { requireInstanceAdmin } from './instance-admin.ts';
import {
  CronStatusSchema,
  cronStatus,
  IncidentSchema,
  incidentStatus,
  SloWindowSchema,
  sloStatus,
} from './status.ts';
import { apiVersionSunsets, SUNSET_CRITICAL_DAYS, SUNSET_WARN_DAYS, utcToday } from './sunset.ts';

const SystemStatusSchema = z.object({
  broker: BrokerStatusSchema,
  slo: z.object({
    targets: z.object({
      onTimePct: z.number(),
      duplicates: z.number().int(),
      unconfirmedPct: z.number(),
    }),
    day: SloWindowSchema,
    week: SloWindowSchema,
  }),
  cron: z.array(CronStatusSchema),
  incidents: z.array(IncidentSchema),
  assistant: z
    .object({
      model: z.string(),
      month: z.string(),
      spentUsdMicros: z.number().int(),
      capUsdMicros: z.number().int().nullable(),
      level: z.enum(['no_cap', 'ok', 'near', 'reached']),
    })
    .nullable(),
  apiVersions: z.array(
    z.object({
      provider: z.string(),
      version: z.string(),
      sunsetOn: z.iso.date().nullable(),
      daysLeft: z.number().int().nullable(),
      level: z.enum(['ok', 'warn', 'critical']),
    }),
  ),
});

const systemStatusRoute = defineRoute({
  id: 'system.status',
  method: 'GET',
  path: '/v1/workspaces/:workspaceId/system',
  auth: 'session',
  action: 'instance:read',
  params: z.object({ workspaceId: z.string() }),
  response: SystemStatusSchema,
  summary: 'Read the instance status',
  description: `Instance-wide: only for a session whose email is listed in KRONAUT_INSTANCE_ADMINS and who is an owner or admin of the workspace; never an API key. broker says whether the credential broker answers: unreachable means no broker listens, not_answering means one accepts the call but gives no answer. slo holds the publishing SLOs for the last 24 hours (day) and 7 days (week): onTimePct excludes provider 5xx, and a percentage is null when the window is empty. cron is the last run per task; stale means no run, or a start older than twice the task's interval, and detail is set only for a failed run. incidents are the open provider app incidents plus those resolved in the last 7 days, newest first, at most 50. apiVersions are the pinned provider API versions: warn at ${SUNSET_WARN_DAYS} days or fewer before the sunset, critical at ${SUNSET_CRITICAL_DAYS} or fewer or after it. assistant is the built-in assistant's model and what its calls cost this calendar month (UTC), in millionths of a US dollar, with the largest possible cost of the calls still running; capUsdMicros is null without a cap; level is near over 80% of the cap, when a call with a large possible cost may already be refused, and reached once nothing is left; assistant is null until the operator has set a key and a model.`,
  tags: ['system'],
});

type AssistantMonth = NonNullable<z.input<typeof SystemStatusSchema>['assistant']>;

export interface SystemRouteDeps {
  readonly providers: ProviderRegistry;
  readonly cronTasks: readonly CronTask[];
  readonly instanceAdmins: readonly string[];
  readonly assistantMonth?: ((trx: TenantDb) => Promise<AssistantMonth>) | null | undefined;
  readonly broker: BrokerClient;
}

export function systemStatusRoutes({
  providers,
  cronTasks,
  instanceAdmins,
  assistantMonth = null,
  broker,
}: SystemRouteDeps): BoundRoute[] {
  return [
    bindRoute(systemStatusRoute, async ({ params }, ctx) => {
      const workspaceId = pathId('workspace', params.workspaceId);
      ctx.authorize('instance:read', { workspaceId });
      const { userId } = requireSession(ctx);
      const status = await ctx.tenant(async (trx) => {
        await requireInstanceAdmin(trx, userId, instanceAdmins);
        return {
          slo: await sloStatus(trx, ctx.now),
          cron: await cronStatus(trx, ctx.now, cronTasks),
          incidents: await incidentStatus(trx, ctx.now),
          assistant: assistantMonth === null ? null : await assistantMonth(trx),
        };
      });
      const manifests = providers.list().map((entry) => entry.manifest);
      return {
        body: {
          ...status,
          broker: await brokerStatus(broker),
          apiVersions: apiVersionSunsets(manifests, utcToday(ctx.now)),
        },
      };
    }),
  ];
}
