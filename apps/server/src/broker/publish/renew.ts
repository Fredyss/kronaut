import { inWorkspace } from '../../broker-steps/network/deps.ts';
import { flagAccount, flagApp } from '../../broker-steps/refresh/incidents.ts';
import { refreshCredential } from '../../broker-steps/refresh/refresh.ts';
import type { RunAnswer } from './begin.ts';
import type { PublishRunDeps } from './deps.ts';
import type { FlagTarget } from './record.ts';

export type Renewed = NonNullable<Extract<RunAnswer, { kind: 'failed' }>['refresh']>;

export async function renew(deps: PublishRunDeps, target: FlagTarget): Promise<Renewed> {
  const { workspaceId, accountId, attemptId: correlationId, providerAppId } = target;
  const { id, version } = target.fence;
  const credential = { workspaceId, credentialId: id, expectedVersion: version };
  const outcome = await refreshCredential(deps, credential, 'wait');
  if (outcome.kind === 'refreshed') return 'refreshed';
  if (outcome.kind === 'app') {
    const { code } = outcome;
    await inWorkspace(deps, workspaceId, (trx) =>
      flagApp(trx, { workspaceId, providerAppId, code, correlationId }),
    );
    return 'app';
  }
  if (outcome.kind !== 'rejected') return 'later';
  await inWorkspace(deps, workspaceId, (trx) =>
    flagAccount(trx, {
      workspaceId,
      socialAccountId: accountId,
      fence: { id, version: outcome.fromVersion },
      incident: outcome.lost ? 'refresh_token_lost' : 'auth_revoked',
      correlationId,
    }),
  );
  return outcome.lost ? 'lost' : 'rejected';
}
