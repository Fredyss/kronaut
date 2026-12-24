import type { WorkspaceFiles } from '../../flow/workspace-deletion/finish.ts';
import type { ExportFiles } from './files.ts';

// A file is named after its export alone, so the rows say which ones are the workspace's.
export function workspaceExportFiles(files: ExportFiles): WorkspaceFiles {
  return {
    async removePage(trx, workspaceId) {
      const rows = await trx
        .selectFrom('workspace_exports')
        .select('id')
        .where('workspace_id', '=', workspaceId)
        .execute();
      const exported = new Set(rows.map((row) => row.id));
      for (const file of await files.list()) {
        if (exported.has(file.exportId)) await files.remove(file);
      }
      return null;
    },
  };
}
