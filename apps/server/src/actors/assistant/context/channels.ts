import { decodePublicId } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../../base/http/errors.ts';
import type { NamedId } from '../question.ts';

function idsOf(named: readonly NamedId[]): string[] {
  return named.flatMap(({ publicId }) => decodePublicId('socialAccount', publicId) ?? []);
}

export async function knownChannels(trx: TenantDb, workspaceId: string, named: readonly NamedId[]) {
  const ids = idsOf(named);
  if (ids.length === 0) return [];
  return await trx
    .selectFrom('social_accounts')
    .select([
      'id',
      'provider',
      'display_name',
      'brand_id',
      'location_id',
      'capabilities',
      'saved_text_id',
    ])
    .where('workspace_id', '=', workspaceId)
    .where('id', 'in', ids)
    .execute();
}

export type Channel = Awaited<ReturnType<typeof knownChannels>>[number];

export function refused(path: string, code: string): HttpError {
  return new HttpError('unprocessable', 'The assistant can’t be asked like this.', {
    details: [{ path, code }],
  });
}

export async function requireChannels(
  trx: TenantDb,
  workspaceId: string,
  named: readonly NamedId[],
): Promise<Channel[]> {
  const known = await knownChannels(trx, workspaceId, named);
  return named.map(({ path, publicId }) => {
    const id = decodePublicId('socialAccount', publicId);
    const channel = known.find((row) => row.id === id);
    if (channel === undefined) throw refused(path, 'not_found');
    return channel;
  });
}
