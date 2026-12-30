import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { storedSpellings } from '../../base/config/email-address.ts';

interface LoginRow {
  user_id: string;
  password_hash: string | null;
  second_factor: 'working' | 'stuck' | 'none';
}

interface WorkspaceRow {
  workspace_id: string;
  organization_id: string;
  name: string;
  role: string;
  can_approve: boolean;
}

interface PasswordChange {
  readonly from: string | null;
  readonly to: string;
}

export async function lookupLogin(trx: TenantDb, email: string, rpId: string) {
  const result = await sql<LoginRow>`
    select login.* from unnest(${storedSpellings(email)}::text[]) with ordinality as spelling (email, place),
      lateral auth_login_lookup(spelling.email, ${rpId}) as login
     order by spelling.place limit 1
  `.execute(trx);
  return result.rows[0];
}

export async function readUserWorkspaces(trx: TenantDb, userId: string) {
  const result = await sql<WorkspaceRow>`
          select * from auth_user_workspaces(${userId})
        `.execute(trx);
  return result.rows;
}

interface ClosedRow {
  workspace_id: string;
  name: string;
  deletion_requested_at: Date;
}

export async function readClosedWorkspaces(trx: TenantDb, userId: string) {
  const result = await sql<ClosedRow>`
    select * from auth_user_closed_workspaces(${userId})
     order by deletion_requested_at, workspace_id
  `.execute(trx);
  return result.rows;
}

export async function replacePasswordHash(
  trx: TenantDb,
  userId: string,
  { from, to }: PasswordChange,
): Promise<boolean> {
  const updated = await trx
    .updateTable('users')
    .set({ password_hash: to })
    .where('id', '=', userId)
    .where('erased_at', 'is', null)
    .where(sql<boolean>`password_hash is not distinct from ${from}`)
    .executeTakeFirst();
  return updated.numUpdatedRows === 1n;
}
