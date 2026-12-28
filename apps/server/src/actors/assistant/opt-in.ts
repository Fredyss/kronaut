import { toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { writeResourceAudit } from '../../access/audit/write.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { requireSession } from '../../identity/auth/events.ts';
import { AI_COMPANY, DATA_VERSION } from './data-list.ts';

export interface OptIn {
  readonly enabledAt: Date;
  readonly current: boolean;
}

interface Agreement {
  readonly company: string;
  readonly data_version: number;
}

function isCurrent({ company, data_version }: Agreement): boolean {
  return company === AI_COMPANY && data_version === DATA_VERSION;
}

export async function readOptIn(trx: TenantDb, workspaceId: string): Promise<OptIn | null> {
  const row = await trx
    .selectFrom('assistant_settings')
    .select(['company', 'data_version', 'enabled_at'])
    .where('workspace_id', '=', workspaceId)
    .executeTakeFirst();
  return row === undefined ? null : { enabledAt: row.enabled_at, current: isCurrent(row) };
}

function audit(trx: TenantDb, ctx: RequestContext, workspaceId: string, change: AuditedChange) {
  return writeResourceAudit(trx, ctx, {
    workspaceId,
    action: change.action,
    resourceKind: 'assistant',
    resourceId: workspaceId,
    args: { company: change.company, data_version: change.data_version },
  });
}

interface AuditedChange extends Agreement {
  readonly action: 'assistant.enabled' | 'assistant.disabled';
}

export async function optIn(trx: TenantDb, ctx: RequestContext, workspaceId: string) {
  const agreement = { company: AI_COMPANY, data_version: DATA_VERSION };
  const signed = {
    ...agreement,
    enabled_by_user_id: requireSession(ctx).userId,
    enabled_at: toDate(ctx.now),
  };
  // An opt-in that already covers this company and list keeps its date and its person.
  const row = await trx
    .insertInto('assistant_settings')
    .values({ workspace_id: workspaceId, ...signed })
    .onConflict((conflict) =>
      conflict
        .column('workspace_id')
        .doUpdateSet(signed)
        .where((eb) =>
          eb.or([
            eb('assistant_settings.company', '!=', AI_COMPANY),
            eb('assistant_settings.data_version', '!=', DATA_VERSION),
          ]),
        ),
    )
    .returning('workspace_id')
    .executeTakeFirst();
  if (row !== undefined) {
    await audit(trx, ctx, workspaceId, { action: 'assistant.enabled', ...agreement });
  }
}

export async function optOut(trx: TenantDb, ctx: RequestContext, workspaceId: string) {
  const row = await trx
    .deleteFrom('assistant_settings')
    .where('workspace_id', '=', workspaceId)
    .returning(['company', 'data_version'])
    .executeTakeFirst();
  if (row !== undefined) {
    await audit(trx, ctx, workspaceId, { action: 'assistant.disabled', ...row });
  }
}
