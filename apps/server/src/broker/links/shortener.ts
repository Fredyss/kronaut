import { randomUUID } from 'node:crypto';
import type { Keyring } from '@kronaut/credentials';
import type { Database, TenantDb } from '@kronaut/db';
import type { HttpClient } from '@kronaut/egress';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { InvalidRequest } from '../../base/broker/dispatch.ts';
import {
  openShortenerKey,
  sealShortenerKey,
} from '../../infrastructure/credentials/shortener-key.ts';
import { ShortenerFailed } from '../../records/short-links/failure.ts';
import {
  shortenerBaseUrl,
  shortenerDomain,
  shortenerKey,
} from '../../records/short-links/input.ts';
import { createShortener } from '../../records/short-links/shortener.ts';

export interface ShortenerDeps {
  readonly db: Database;
  readonly keyring: Keyring;
  readonly http: HttpClient;
}

type Change = BrokerInput<'shortener.check'>;
type Saved = BrokerInput<'shortener.save'>;
type Row = NonNullable<Awaited<ReturnType<typeof lockedRow>>>;
type Refusal = 'exists' | 'not_found' | 'changed' | 'key_required';

function lockedRow(trx: TenantDb, workspaceId: string) {
  return trx
    .selectFrom('link_shorteners')
    .select(['id', 'provider', 'base_url', 'domain', 'updated_at'])
    .select(['key_ciphertext', 'key_nonce', 'key_wrapped_dek', 'kek_version', 'aad_v'])
    .where('workspace_id', '=', workspaceId)
    .forUpdate()
    .executeTakeFirst();
}

function checked<C extends Change>(change: C): C {
  try {
    return {
      ...change,
      baseUrl: shortenerBaseUrl(change.provider, change.baseUrl),
      domain: shortenerDomain(change.domain),
      apiKey: change.apiKey === null ? null : shortenerKey(change.apiKey),
    };
  } catch {
    throw new InvalidRequest('the shortener settings are not valid');
  }
}

// The stored key goes only where it was saved for: another address, or another shortener, needs its own.
function refusalOf(row: Row | undefined, change: Change): Refusal | null {
  const { replaces } = change;
  if (replaces === null) {
    if (row !== undefined) return 'exists';
    return change.apiKey === null ? 'key_required' : null;
  }
  if (row === undefined) return 'not_found';
  const same = row.id === replaces.id && row.updated_at.toISOString() === replaces.updatedAt;
  if (!same || row.provider !== change.provider) return 'changed';
  return change.apiKey === null && row.base_url !== change.baseUrl ? 'key_required' : null;
}

function inWorkspace<T>(deps: ShortenerDeps, workspaceId: string, run: (trx: TenantDb) => T) {
  return deps.db.withTenant(workspaceId, { kind: 'system' }, async (trx) => await run(trx));
}

export async function checkShortener(
  deps: ShortenerDeps,
  input: Change,
  signal: AbortSignal,
): Promise<BrokerAnswer<'shortener.check'>> {
  const change = checked(input);
  const { workspaceId, provider, baseUrl, domain } = change;
  const row = await inWorkspace(deps, workspaceId, (trx) => lockedRow(trx, workspaceId));
  const refusal = refusalOf(row, change);
  if (refusal !== null) return { result: refusal };
  const key = change.apiKey ?? (row === undefined ? '' : storedKey(deps, workspaceId, row));
  const config = { provider, baseUrl, domain, key };
  try {
    await createShortener({ http: deps.http, config, signal }).checkKey();
    return { result: 'ok' };
  } catch (error) {
    const unauthorized = error instanceof ShortenerFailed && error.kind === 'unauthorized';
    return { result: unauthorized ? 'unauthorized' : 'unreachable' };
  }
}

function storedKey({ keyring }: ShortenerDeps, workspaceId: string, row: Row): string {
  return openShortenerKey(
    keyring,
    { shortenerId: row.id, workspaceId, provider: row.provider },
    row,
  );
}

async function audit(
  trx: TenantDb,
  { workspaceId, who }: Pick<Saved, 'workspaceId' | 'who'>,
  event: { readonly action: string; readonly id: string; readonly args: object },
): Promise<void> {
  await trx
    .insertInto('audit_events')
    .values({
      workspace_id: workspaceId,
      actor_kind: 'user',
      actor_id: who.userId,
      surface: 'ui',
      action: event.action,
      resource_kind: 'link_shortener',
      resource_id: event.id,
      outcome: 'ok',
      args_summary: JSON.stringify(event.args),
      correlation_id: randomUUID(),
      request_id: who.requestId,
    })
    .execute();
}

function sealedKey({ keyring }: ShortenerDeps, change: Saved, id: string) {
  const { workspaceId, provider, apiKey } = change;
  if (apiKey === null) return null;
  return sealShortenerKey(keyring, { shortenerId: id, workspaceId, provider }, apiKey);
}

async function insert(trx: TenantDb, deps: ShortenerDeps, change: Saved): Promise<void> {
  const id = randomUUID();
  const sealed = sealedKey(deps, change, id);
  if (sealed === null) throw new Error('a new shortener has no key');
  await trx
    .insertInto('link_shorteners')
    .values({
      workspace_id: change.workspaceId,
      id,
      provider: change.provider,
      base_url: change.baseUrl,
      domain: change.domain,
      ...sealed,
    })
    .execute();
  const args = { provider: change.provider };
  await audit(trx, change, { action: 'link_shortener.connected', id, args });
}

async function update(
  trx: TenantDb,
  deps: ShortenerDeps,
  { change, row }: { readonly change: Saved; readonly row: Row },
): Promise<void> {
  await trx
    .updateTable('link_shorteners')
    .set({
      base_url: change.baseUrl,
      domain: change.domain,
      ...sealedKey(deps, change, row.id),
    })
    .where('workspace_id', '=', change.workspaceId)
    .where('id', '=', row.id)
    .execute();
  const args = {
    base_url: change.baseUrl !== row.base_url,
    domain: change.domain !== row.domain,
    api_key: change.apiKey !== null,
  };
  await audit(trx, change, { action: 'link_shortener.updated', id: row.id, args });
}

export async function saveShortener(
  deps: ShortenerDeps,
  input: Saved,
): Promise<BrokerAnswer<'shortener.save'>> {
  const change = checked(input);
  return await inWorkspace(deps, change.workspaceId, async (trx) => {
    const row = await lockedRow(trx, change.workspaceId);
    const refusal = refusalOf(row, change);
    if (refusal !== null) return { result: refusal };
    if (row === undefined) await insert(trx, deps, change);
    else await update(trx, deps, { change, row });
    return { result: 'saved' as const };
  });
}

export async function removeShortener(
  deps: ShortenerDeps,
  input: BrokerInput<'shortener.remove'>,
): Promise<BrokerAnswer<'shortener.remove'>> {
  return await inWorkspace(deps, input.workspaceId, async (trx) => {
    const row = await trx
      .deleteFrom('link_shorteners')
      .where('workspace_id', '=', input.workspaceId)
      .returning(['id', 'provider'])
      .executeTakeFirst();
    if (row === undefined) return { result: 'not_found' as const };
    const args = { provider: row.provider };
    await audit(trx, input, { action: 'link_shortener.removed', id: row.id, args });
    return { result: 'removed' as const };
  });
}
