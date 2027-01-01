import { encodePublicId } from '@kronaut/core';
import type { Database } from '@kronaut/db';
import { createStaging } from '@kronaut/media';
import { TEST_SEALING } from '@kronaut/media/testing';
import { manifests } from '@kronaut/providers/manifests';
import { runtimes } from '@kronaut/providers/runtime';
import { sql } from 'kysely';
import { createProviderRegistry } from '../../base/providers/providers.ts';
import { mediaFiles } from '../media/workspace-files.ts';
import type { ExportsDb, Tenant } from '../workspace-export/testing/setup.ts';
import { workspaceExportFiles } from '../workspace-export/workspace-files.ts';
import type { DeletionTaskDeps } from './tasks.ts';

export function workspacePath({ workspaceId }: Pick<Tenant, 'workspaceId'>, path = ''): string {
  return `/v1/workspaces/${encodePublicId('workspace', workspaceId)}${path}`;
}

export function undoPath({ workspaceId }: Pick<Tenant, 'workspaceId'>): string {
  return `/v1/me/closed-workspaces/${encodePublicId('workspace', workspaceId)}/undo-deletion`;
}

// The database takes no other time than now, so the trigger is off for this one statement.
export async function requestedHoursAgo(
  owner: Database,
  workspaceId: string,
  hours: number,
): Promise<void> {
  await owner.withActor({ kind: 'cli' }, async (trx) => {
    await sql`set local session_replication_role = replica`.execute(trx);
    await sql`
      update workspaces set deletion_requested_at = clock_timestamp() - make_interval(hours => ${hours})
       where id = ${workspaceId}`.execute(trx);
  });
}

export function deletionDepsOf(
  exports: ExportsDb,
  staging = createStaging('/nonexistent', TEST_SEALING),
) {
  const { db, store, files, deletionLog: log } = exports;
  return {
    db,
    log,
    broker: exports.broker,
    logger: exports.deps.logger,
    providers: createProviderRegistry(manifests, runtimes),
    files: [mediaFiles({ store, staging }), workspaceExportFiles(files)],
  } satisfies DeletionTaskDeps;
}
