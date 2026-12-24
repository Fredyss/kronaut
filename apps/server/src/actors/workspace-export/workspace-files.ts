import type { Actor, Database } from '@kronaut/db';
import type { WorkspaceFiles } from '../../flow/workspace-deletion/finish.ts';
import type { ExportFiles } from './files.ts';

const SYSTEM: Actor = { kind: 'system' };

// A file is named after its export alone, so the rows say which ones are the workspace's.
export function workspaceExportFiles(db: Database, files: ExportFiles): WorkspaceFiles {
  return {
    async removeAll(workspaceId) {
      const rows = await db.withTenant(workspaceId, SYSTEM, (trx) =>
        trx
          .selectFrom('workspace_exports')
          .select('id')
          .where('workspace_id', '=', workspaceId)
          .execute(),
      );
      const exported = new Set(rows.map((row) => row.id));
      for (const file of await files.list()) {
        if (exported.has(file.exportId)) await files.remove(file);
      }
    },
  };
}
