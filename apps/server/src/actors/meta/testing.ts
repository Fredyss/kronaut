import type { Actor, Database, TenantDb } from '@kronaut/db';

const CLI: Actor = { kind: 'cli' };

async function addCredential(trx: TenantDb, workspaceId: string, accountId: string) {
  await trx
    .insertInto('account_credentials')
    .values({
      workspace_id: workspaceId,
      social_account_id: accountId,
      kind: 'page_token',
      ciphertext: Buffer.from('x'),
      nonce: Buffer.from('x'),
      wrapped_dek: Buffer.from('x'),
      kek_version: 1,
    })
    .execute();
}

interface AccountFixture {
  readonly label: string;
  readonly provider: string;
  readonly appId: string;
  readonly accountId: string;
  readonly subjectId: string | null;
}

export async function reconnectAccount(
  root: Database,
  id: string,
  subjectId: string,
): Promise<void> {
  await root.withActor(CLI, async (trx) => {
    const row = await trx
      .updateTable('social_accounts')
      .set({ status: 'active', status_reason: null, provider_subject_id: subjectId })
      .where('id', '=', id)
      .returning(['id', 'workspace_id'])
      .executeTakeFirstOrThrow();
    await addCredential(trx, row.workspace_id, row.id);
  });
}

export async function seedAccount(
  root: Database,
  workspaceId: string,
  fixture: AccountFixture,
): Promise<string> {
  return await root.withActor(CLI, async (trx) => {
    const { id } = await trx
      .insertInto('social_accounts')
      .values({
        workspace_id: workspaceId,
        provider: fixture.provider,
        provider_app_id: fixture.appId,
        provider_account_id: fixture.accountId,
        provider_subject_id: fixture.subjectId,
        account_kind: 'page',
        handle: `${fixture.label}-handle`,
        display_name: `${fixture.label} name`,
        profile_url: `https://www.example.test/${fixture.label}`,
      })
      .returning('id')
      .executeTakeFirstOrThrow();
    await addCredential(trx, workspaceId, id);
    return id;
  });
}
