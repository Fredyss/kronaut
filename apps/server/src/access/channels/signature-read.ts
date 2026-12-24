import { decodePublicId, encodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { HttpError } from '../../base/http/errors.ts';

export const SignatureSchema = z.object({
  id: z.string(),
  name: z.string(),
  doc: z.record(z.string(), z.unknown()),
});

type Signature = z.input<typeof SignatureSchema>;

export async function loadSignatures(
  trx: TenantDb,
  workspaceId: string,
  savedTextIds: readonly string[],
): Promise<ReadonlyMap<string, Signature>> {
  if (savedTextIds.length === 0) return new Map();
  const rows = await trx
    .selectFrom('saved_texts')
    .select(['id', 'name', 'doc'])
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', [...new Set(savedTextIds)])
    .execute();
  return new Map(
    rows.map(({ id, name, doc }) => [
      id,
      { id: encodePublicId('savedText', id), name, doc: doc as Signature['doc'] },
    ]),
  );
}

function unknownText(): HttpError {
  return new HttpError('unprocessable', 'The saved text was not found.', {
    details: [{ path: 'body.savedTextId', code: 'not_found' }],
  });
}

// The share lock stops a concurrent delete from turning the foreign key into a 500.
export async function requireSavedText(trx: TenantDb, workspaceId: string, value: string) {
  const id = decodePublicId('savedText', value);
  if (id === null) throw unknownText();
  const row = await trx
    .selectFrom('saved_texts')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('id', '=', id)
    .forKeyShare()
    .executeTakeFirst();
  if (row === undefined) throw unknownText();
  return row.id;
}
