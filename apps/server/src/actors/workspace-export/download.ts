import type { ZipBody } from '@kronaut/contract';
import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import type { ExportFiles, OpenedZip } from './files.ts';
import { type ExportRef, lockExport, markExpired, recordExport } from './store.ts';

async function lockedZip(
  trx: TenantDb,
  files: ExportFiles,
  ref: ExportRef,
): Promise<OpenedZip | null> {
  const row = await lockExport(trx, ref);
  if (row?.state !== 'ready' || row.over) return null;
  const zip = await files.open(ref.id);
  if (zip === null) await markExpired(trx, ref);
  return zip;
}

export async function openExport(
  ctx: RequestContext,
  files: ExportFiles,
  ref: ExportRef,
): Promise<ZipBody> {
  const opened: OpenedZip[] = [];
  try {
    await ctx.tenant(async (trx) => {
      const zip = await lockedZip(trx, files, ref);
      if (zip === null) return;
      opened.push(zip);
      await recordExport(trx, ctx, ref, 'workspace.export_downloaded');
    }, 'write');
  } catch (error) {
    await Promise.all(opened.map((zip) => zip.close()));
    throw error;
  }
  const [zip] = opened;
  if (zip === undefined) throw new HttpError('not_found', 'Export not found.');
  const day = ctx.now.toString().slice(0, 10);
  return { fileName: `kronaut-export-${day}.zip`, bytes: zip.bytes, stream: zip.stream() };
}
