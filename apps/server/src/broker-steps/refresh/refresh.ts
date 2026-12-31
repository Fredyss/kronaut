import { randomUUID } from 'node:crypto';
import type { IssuedCredentials, ProviderManifest } from '@kronaut/core';
import { toProviderFailure } from '@kronaut/providers/failure';
import { Temporal } from 'temporal-polyfill';
import { SYSTEM } from '../../access/post-access/lock.ts';
import { holdSecretsOf, secretFreeLogger } from '../../base/broker/secrets.ts';
import { ACCESS_LEAD_MS, canRefresh } from '../../base/providers/expiry.ts';
import { createBaseContext, type ProviderEntry } from '../../base/providers/providers.ts';
import {
  loadCredentialById,
  type RefreshableCredential,
} from '../../infrastructure/credentials/credential-store.ts';
import type { NetworkDeps } from '../network/deps.ts';
import { expiringAt, openExpiring, type Renewal, warningState } from './expiring.ts';
import { flagAccount, flagApp } from './incidents.ts';
import {
  acquire,
  classify,
  consumesToken,
  lockChannelStatus,
  persist,
  release,
  waitForVersion,
} from './refresh-lease.ts';

export type RefreshMode = 'wait' | 'skip';

export type RefreshOutcome =
  | { readonly kind: 'refreshed'; readonly version: number }
  | { readonly kind: 'skipped'; readonly disconnected?: true }
  | { readonly kind: 'rejected'; readonly lost: boolean; readonly fromVersion: number }
  | { readonly kind: 'app'; readonly code: string }
  | { readonly kind: 'transient' };

export interface RefreshDeps extends NetworkDeps {
  readonly workerId: string;
}

export interface RefreshTarget {
  readonly workspaceId: string;
  readonly credentialId: string;
  readonly expectedVersion: number;
}

export async function refreshCredential(
  deps: RefreshDeps,
  target: RefreshTarget,
  mode: RefreshMode,
): Promise<RefreshOutcome> {
  const owner = `${deps.workerId}:${randomUUID()}`;
  const acquired = await acquire(deps, target, owner);
  if (acquired.kind === 'done') return acquired.outcome;
  if (acquired.kind === 'held') {
    return mode === 'skip' ? { kind: 'skipped' } : await waitForVersion(deps, target);
  }

  const { entry, takeover } = acquired;
  const kind = entry.manifest.auth.refresh;
  const logger = deps.logger.child({
    credentialId: target.credentialId,
    provider: acquired.provider,
  });
  if (takeover) logger.warn('took over an expired refresh lease');
  const { runtime } = entry;
  if (runtime.refresh === undefined)
    throw new Error(`provider ${acquired.provider} cannot refresh`);

  const { signal } = new AbortController();
  const ctx = createBaseContext(entry, secretFreeLogger(logger), signal, deps.now);
  const input = { app: acquired.app, account: acquired.account };
  let issued: IssuedCredentials<unknown>;
  try {
    issued = await runtime.refresh(ctx, { ...input, credentials: acquired.credentials });
  } catch (err) {
    const error = toProviderFailure(err, consumesToken(kind) ? 'public' : 'private').error;
    if (error.kind === 'ambiguous' && consumesToken(kind)) {
      logger.error(
        'a refresh of a single-use token has an unknown outcome; the lease is kept until it expires',
      );
    } else {
      await release(deps, target, owner, logger);
    }
    return classify(error, kind, takeover, target.expectedVersion);
  }
  holdSecretsOf(issued.credentials);
  const hold = { target, owner, provider: acquired.provider, logger };
  const saved = await persist(deps, hold, issued);
  if (saved !== 'disconnected') return saved;
  await release(deps, target, owner, logger);
  await runtime.revoke?.(ctx, { ...input, credentials: issued.credentials }).catch(() => {
    logger.warn('a token renewed during a disconnect could not be revoked');
  });
  return { kind: 'skipped', disconnected: true };
}

function within(at: Date | null, now: Temporal.Instant, leadMs: number): boolean {
  if (at === null) return false;
  const expiresAt = Temporal.Instant.fromEpochMilliseconds(at.getTime());
  return Temporal.Instant.compare(expiresAt, now.add({ milliseconds: leadMs })) <= 0;
}

function isDue(
  auth: ProviderManifest['auth'],
  credential: RefreshableCredential,
  now: Temporal.Instant,
): boolean {
  if (within(credential.accessExpiresAt, now, ACCESS_LEAD_MS)) return true;
  if (auth.refresh === 'self_refresh') {
    return within(credential.accessExpiresAt, now, auth.warnLeadMs);
  }
  if (consumesToken(auth.refresh)) {
    return within(credential.refreshExpiresAt, now, auth.warnLeadMs);
  }
  return false;
}

export interface DueRow {
  readonly workspaceId: string;
  readonly credentialId: string;
}

interface Due extends DueRow {
  readonly credential: RefreshableCredential;
  readonly entry: ProviderEntry;
}

export interface RefreshedRow {
  readonly result: RefreshOutcome['kind'] | 'not_due';
  readonly warning: 'sent' | 'already' | 'none';
}

const NOTHING: RefreshedRow = { result: 'not_due', warning: 'none' };

async function flagOutcome(deps: RefreshDeps, due: Due, outcome: RefreshOutcome): Promise<void> {
  const { workspaceId, credentialId, credential } = due;
  if (outcome.kind === 'rejected') {
    await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
      flagAccount(trx, {
        workspaceId,
        socialAccountId: credential.socialAccountId,
        fence: { id: credentialId, version: outcome.fromVersion },
        incident: outcome.lost ? 'refresh_token_lost' : 'auth_revoked',
      }),
    );
  } else if (outcome.kind === 'app') {
    await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
      flagApp(trx, {
        workspaceId,
        providerAppId: credential.providerAppId,
        code: outcome.code,
      }),
    );
  }
}

async function warnIfExpiring(
  deps: RefreshDeps,
  { workspaceId, credentialId, credential, entry }: Due,
  renewal: Renewal,
  now: Temporal.Instant,
): Promise<RefreshedRow['warning']> {
  const expiresAt = expiringAt(entry.manifest.auth, credential, now, renewal);
  if (expiresAt === null) return 'none';
  const opened = await deps.db.withTenant(workspaceId, SYSTEM, async (trx) => {
    if ((await lockChannelStatus(trx, { workspaceId, credentialId })) !== 'active') return false;
    return await openExpiring(trx, {
      workspaceId,
      socialAccountId: credential.socialAccountId,
      provider: credential.provider,
      expiresAt,
    });
  });
  return opened ? 'sent' : 'none';
}

async function loadDue(deps: RefreshDeps, row: DueRow): Promise<Due | null> {
  const credential = await deps.db.withTenant(row.workspaceId, SYSTEM, async (trx) => {
    if ((await lockChannelStatus(trx, row)) !== 'active') return null;
    return await loadCredentialById(trx, deps.keyring, row);
  });
  const entry = deps.providers.get(credential?.provider ?? '');
  return credential === null || entry === undefined ? null : { ...row, credential, entry };
}

export async function refreshRow(deps: RefreshDeps, row: DueRow): Promise<RefreshedRow> {
  const due = await loadDue(deps, row);
  const now = deps.now();
  if (due === null || !canRefresh(due.entry)) return NOTHING;
  if (!isDue(due.entry.manifest.auth, due.credential, now)) return NOTHING;
  const target = { ...row, expectedVersion: due.credential.version };
  const outcome = await refreshCredential(deps, target, 'skip');
  await flagOutcome(deps, due, outcome);
  return { result: outcome.kind, warning: await warnIfExpiring(deps, due, outcome, now) };
}

// For a call the network refused because the token has expired, although Kronaut thought it still held.
export async function renew(
  deps: RefreshDeps,
  row: DueRow,
  expectedVersion: number,
): Promise<RefreshOutcome['kind'] | 'not_due'> {
  const due = await loadDue(deps, row);
  if (due === null || !canRefresh(due.entry)) return 'not_due';
  const outcome = await refreshCredential(deps, { ...row, expectedVersion }, 'skip');
  await flagOutcome(deps, due, outcome);
  return outcome.kind;
}

// For a token that can't be renewed. The secret is only opened when nobody was warned yet.
export async function warnRow(deps: RefreshDeps, row: DueRow): Promise<RefreshedRow> {
  const state = await deps.db.withTenant(row.workspaceId, SYSTEM, (trx) =>
    warningState(trx, row.workspaceId, row.credentialId),
  );
  if (state === undefined || canRefresh(deps.providers.get(state.provider))) return NOTHING;
  if (state.warned) return { ...NOTHING, warning: 'already' };
  const due = await loadDue(deps, row);
  if (due === null) return NOTHING;
  return { ...NOTHING, warning: await warnIfExpiring(deps, due, 'unrefreshable', deps.now()) };
}
