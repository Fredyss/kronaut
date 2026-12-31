import type { TenantDb } from '@kronaut/db';
import { revokeRetries, toProviderFailure } from '@kronaut/providers/failure';
import { GRANT_REVOKED } from '../../access/channels/retention-rules.ts';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import type { ProviderEntry } from '../../base/providers/providers.ts';
import { inWorkspace, type NetworkDeps, networkContext } from '../../broker-steps/network/deps.ts';
import { flagAccount } from '../../broker-steps/refresh/incidents.ts';
import { loadCredentialById } from '../../infrastructure/credentials/credential-store.ts';
import { openCredentialCall } from '../../infrastructure/credentials/provider-call.ts';

type Input = BrokerInput<'channel.revoke'>;
type Answer = BrokerAnswer<'channel.revoke'>;
type SharesGrant = (a: unknown, b: unknown) => boolean;

interface Revocable {
  readonly entry: ProviderEntry;
  readonly credentialId: string;
  readonly providerAppId: string;
  readonly subject: string | null;
  readonly input: Parameters<NonNullable<ProviderEntry['runtime']['revoke']>>[1];
}

function credentialOf(trx: TenantDb, { workspaceId, accountId }: Input, kind: string) {
  return trx
    .selectFrom('account_credentials')
    .select('id')
    .where('workspace_id', '=', workspaceId)
    .where('social_account_id', '=', accountId)
    .where('kind', '=', kind)
    .executeTakeFirst();
}

// The credential is whatever the channel holds now, so a token that was refreshed after the disconnect is covered.
function load(deps: NetworkDeps, input: Input): Promise<Revocable | null> {
  const { workspaceId, accountId } = input;
  return inWorkspace(deps, workspaceId, async (trx) => {
    const account = await trx
      .selectFrom('social_accounts')
      .select(['status', 'provider', 'provider_subject_id'])
      .where('workspace_id', '=', workspaceId)
      .where('id', '=', accountId)
      .executeTakeFirst();
    const entry = deps.providers.get(account?.provider ?? '');
    if (account?.status !== 'disconnected' || entry?.runtime.revoke === undefined) return null;
    const stored = await credentialOf(trx, input, entry.manifest.auth.kind);
    if (stored === undefined) return null;
    const ref = { workspaceId, credentialId: stored.id };
    const row = await loadCredentialById(trx, deps.keyring, ref);
    if (row === null) return null;
    const call = await openCredentialCall(trx, deps, row);
    if (call === 'no_app') return null;
    return {
      entry,
      credentialId: row.id,
      providerAppId: row.providerAppId,
      subject: account.provider_subject_id,
      input: call.input((value) => entry.runtime.parseCredentials(value)),
    };
  });
}

function parsedOrNull(entry: ProviderEntry, value: unknown): unknown {
  try {
    return entry.runtime.parseCredentials(value);
  } catch (err) {
    if (!(err instanceof Error) || err.name !== 'ZodError') throw err;
    return null;
  }
}

interface Sibling {
  readonly id: string;
  readonly version: number;
  readonly social_account_id: string;
  readonly provider_subject_id: string | null;
}

async function sameGrant(
  trx: TenantDb,
  deps: NetworkDeps,
  target: Revocable & { readonly workspaceId: string; readonly shares: SharesGrant },
  sibling: Sibling,
): Promise<boolean> {
  if (target.subject !== null && sibling.provider_subject_id === target.subject) return true;
  const other = await loadCredentialById(trx, deps.keyring, {
    workspaceId: target.workspaceId,
    credentialId: sibling.id,
  });
  const credentials = other === null ? null : parsedOrNull(target.entry, other.value);
  return credentials !== null && target.shares(target.input.credentials, credentials);
}

function siblingsOf(trx: TenantDb, workspaceId: string, target: Revocable): Promise<Sibling[]> {
  const { manifest } = target.entry;
  return trx
    .selectFrom('account_credentials as c')
    .innerJoin('social_accounts as a', (join) =>
      join.onRef('a.workspace_id', '=', 'c.workspace_id').onRef('a.id', '=', 'c.social_account_id'),
    )
    .select(['c.id', 'c.version', 'c.social_account_id', 'a.provider_subject_id'])
    .where('c.workspace_id', '=', workspaceId)
    .where('c.id', '<>', target.credentialId)
    .where('c.kind', '=', manifest.auth.kind)
    .where('a.provider', '=', manifest.id)
    .where('a.provider_app_id', '=', target.providerAppId)
    .where('a.status', '=', 'active')
    .execute();
}

async function flagSiblings(
  deps: NetworkDeps,
  { workspaceId }: Input,
  target: Revocable,
): Promise<number> {
  const { runtime, manifest } = target.entry;
  const shares = runtime.sharesGrant;
  if (shares === undefined || manifest.dataRetention === undefined) return 0;
  const revoked = { ...target, workspaceId, shares };
  return await inWorkspace(deps, workspaceId, async (trx) => {
    let flagged = 0;
    for (const row of await siblingsOf(trx, workspaceId, target)) {
      if (!(await sameGrant(trx, deps, revoked, row))) continue;
      const done = await flagAccount(trx, {
        workspaceId,
        socialAccountId: row.social_account_id,
        fence: { id: row.id, version: row.version },
        incident: 'auth_revoked',
        statusReason: GRANT_REVOKED,
      });
      if (done) flagged++;
    }
    return flagged;
  });
}

export async function revoke(
  deps: NetworkDeps,
  input: Input,
  signal: AbortSignal,
): Promise<Answer> {
  const target = await load(deps, input);
  if (target === null) return { result: 'skipped', flagged: 0 };
  const { entry } = target;
  try {
    await entry.runtime.revoke?.(networkContext(deps, entry, signal), target.input);
  } catch (err) {
    const { error } = toProviderFailure(err, 'private');
    const reason = error.kind;
    deps.logger.warn({ provider: entry.manifest.id, reason }, 'revoking a token failed');
    return { result: revokeRetries(error) ? 'try_later' : 'refused', flagged: 0 };
  }
  return { result: 'revoked', flagged: await flagSiblings(deps, input, target) };
}
