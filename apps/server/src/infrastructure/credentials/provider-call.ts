import type { CredentialKind, RefreshInput } from '@kronaut/core';
import type { Keyring } from '@kronaut/credentials';
import type { TenantDb } from '@kronaut/db';
import { loadCredential, type RefreshableCredential } from './credential-store.ts';
import { loadProviderApp, type StoredProviderApp } from './provider-app-store.ts';

export interface ProviderCallDeps {
  readonly keyring: Keyring;
  readonly publicBaseUrl: string;
}

export interface CallAccount {
  readonly id: string;
  readonly provider_app_id: string;
  readonly provider_account_id: string;
  readonly handle: string | null;
}

export interface ProviderCall {
  readonly fence: { readonly id: string; readonly version: number };
  readonly app: StoredProviderApp;
  input<C>(parse: (value: unknown) => C): RefreshInput<C>;
}

function providerCall(
  fence: ProviderCall['fence'],
  app: StoredProviderApp,
  account: { readonly providerAccountId: string; readonly handle: string | null },
  value: unknown,
): ProviderCall {
  return {
    fence,
    app,
    input: (parse) => ({
      app: app.app,
      account: {
        providerAccountId: account.providerAccountId,
        ...(account.handle === null ? {} : { handle: account.handle }),
      },
      credentials: parse(value),
    }),
  };
}

export async function openAccountCall(
  trx: TenantDb,
  deps: ProviderCallDeps,
  target: {
    readonly workspaceId: string;
    readonly account: CallAccount;
    readonly kind: CredentialKind;
  },
): Promise<ProviderCall | 'no_credential' | 'no_app'> {
  const { workspaceId, account } = target;
  const credential = await loadCredential(trx, deps.keyring, {
    workspaceId,
    socialAccountId: account.id,
    kind: target.kind,
  });
  if (credential === null) return 'no_credential';
  const app = await loadProviderApp(
    trx,
    deps.keyring,
    { id: account.provider_app_id },
    { publicBaseUrl: deps.publicBaseUrl },
  );
  if (app === null) return 'no_app';
  const fence = { id: credential.id, version: credential.version };
  const shown = { providerAccountId: account.provider_account_id, handle: account.handle };
  return providerCall(fence, app, shown, credential.value);
}

export async function openCredentialCall(
  trx: TenantDb,
  deps: ProviderCallDeps,
  row: RefreshableCredential,
): Promise<ProviderCall | 'no_app'> {
  const app = await loadProviderApp(
    trx,
    deps.keyring,
    { id: row.providerAppId },
    { publicBaseUrl: deps.publicBaseUrl, keys: { use: 'bound', keyId: row.clientKeyId } },
  );
  if (app === null) return 'no_app';
  return providerCall({ id: row.id, version: row.version }, app, row, row.value);
}
