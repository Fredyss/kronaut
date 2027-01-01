import { randomUUID } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';

interface SystemAudit {
  readonly workspaceId: string;
  readonly errorCode?: string;
  readonly correlationId?: string | undefined;
}

export interface ChannelAudit extends SystemAudit {
  readonly accountId: string;
  readonly action: string;
  readonly reason?: string | undefined;
  readonly operator?: boolean | undefined;
}

export async function auditChannel(trx: TenantDb, event: ChannelAudit): Promise<void> {
  await trx
    .insertInto('audit_events')
    .values({
      ...systemColumns(event),
      ...(event.operator ? { actor_kind: 'cli', surface: 'cli' } : { surface: 'worker' }),
      action: event.action,
      resource_kind: 'social_account',
      resource_id: event.accountId,
      social_account_ids: [event.accountId],
      ...(event.reason === undefined
        ? {}
        : { args_summary: JSON.stringify({ reason: event.reason }) }),
    })
    .execute();
}

export interface BrokenApp extends SystemAudit {
  readonly appId: string;
  readonly surface: 'worker' | 'ui';
  readonly errorCode: string;
  readonly requestId?: string;
}

export async function auditBrokenApp(trx: TenantDb, event: BrokenApp): Promise<void> {
  await trx
    .insertInto('audit_events')
    .values({
      ...systemColumns(event),
      surface: event.surface,
      action: 'provider_app.misconfigured',
      resource_kind: 'provider_app',
      resource_id: event.appId,
      request_id: event.requestId ?? null,
    })
    .execute();
}

function systemColumns(event: SystemAudit) {
  return {
    workspace_id: event.workspaceId,
    actor_kind: 'system',
    outcome: 'ok',
    error_code: event.errorCode ?? null,
    correlation_id: event.correlationId ?? randomUUID(),
  };
}
