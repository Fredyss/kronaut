import type { TenantDb } from '@kronaut/db';

interface ServerApp {
  readonly provider: string;
  readonly client_id: string;
}

interface OperatorEvents {
  readonly 'cli.provider_app_registered': ServerApp;
  readonly 'cli.provider_app_removed': ServerApp;
  readonly 'cli.provider_app_restored': { readonly provider: string };
  readonly 'cli.provider_app_secret_replaced': { readonly provider: string };
  readonly 'cli.provider_app_review_set': {
    readonly provider: string;
    readonly review_state: string;
  };
  readonly 'cli.signing_key_created': { readonly kid: string; readonly status: 'next' | 'active' };
  readonly 'cli.signing_key_activated': {
    readonly kid: string;
    readonly retired_kid: string | null;
  };
  readonly 'cli.signing_key_deleted': { readonly kid: string };
}

export async function writeOperatorEvent<Kind extends keyof OperatorEvents>(
  trx: TenantDb,
  kind: Kind,
  providerAppId: string,
  detail: OperatorEvents[Kind],
): Promise<void> {
  await trx
    .insertInto('security_events')
    .values({ kind, detail: JSON.stringify({ provider_app_id: providerAppId, ...detail }) })
    .execute();
}
