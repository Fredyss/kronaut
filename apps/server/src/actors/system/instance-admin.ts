import type { TenantDb } from '@kronaut/db';
import { HttpError } from '../../base/http/errors.ts';
import { isInstanceAdmin } from '../../identity/auth/instance-admins.ts';
import { readUser } from '../../identity/auth/profile.ts';

export const NOT_INSTANCE_ADMIN =
  'Only the instance admins listed in KRONAUT_INSTANCE_ADMINS can read this.';

export async function requireInstanceAdmin(
  trx: TenantDb,
  userId: string,
  instanceAdmins: readonly string[],
): Promise<void> {
  const user = await readUser(trx, userId);
  if (!isInstanceAdmin(instanceAdmins, user?.email ?? null)) {
    throw new HttpError('forbidden', NOT_INSTANCE_ADMIN);
  }
}
