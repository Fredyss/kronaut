import { actorSetting, type TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { normalizeEmail } from '../../../base/config/email-address.ts';

export const NAME_MAX_LENGTH = 120;
// As the iana_tz domain in the database.
export const IANA_TZ = /^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)*$/;
const SLUG_MAX_LENGTH = 63;

export interface NewOwner {
  readonly email: string;
  readonly name: string;
  readonly workspace: string;
  readonly slug: string;
  readonly timezone: string;
  readonly locale: string;
}

export interface NewOwnerIds {
  readonly userId: string;
  readonly workspaceId: string;
}

export function slugify(name: string, maxLength = SLUG_MAX_LENGTH): string {
  return name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, maxLength)
    .replace(/-+$/, '');
}

export async function actAs(trx: TenantDb, userId: string): Promise<void> {
  await sql`select set_config('app.actor', ${actorSetting({ kind: 'user', id: userId })}, true)`.execute(
    trx,
  );
}

// The caller's transaction acts for the new person from here on.
export async function insertOwner(
  trx: TenantDb,
  { email, name, workspace, slug, timezone, locale }: NewOwner,
): Promise<NewOwnerIds> {
  const user = await sql<{ id: string }>`
    select auth_create_user(${email}, ${normalizeEmail(email)}, ${name}, null, ${locale}) as id
  `.execute(trx);
  const userId = user.rows[0]?.id;
  if (userId === undefined) throw new Error('auth_create_user returned no id');
  await actAs(trx, userId);
  const provisioned = await sql<{ workspace_id: string }>`
    select workspace_id from provision_organization(${name}, ${workspace}, ${slug}, ${timezone})
  `.execute(trx);
  const workspaceId = provisioned.rows[0]?.workspace_id;
  if (workspaceId === undefined) throw new Error('provision_organization returned no workspace');
  return { userId, workspaceId };
}
