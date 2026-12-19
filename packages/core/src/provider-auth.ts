import type { CredentialKind, RefreshKind } from './provider-contract.ts';

interface AuthBase {
  readonly kind: CredentialKind;
  readonly refresh: RefreshKind;
  readonly accessTtlMs?: number;
  readonly refreshTtlMs?: number;
  readonly warnLeadMs: number;
  readonly scopes?: readonly string[];
  readonly insightsScope?: string;
}

export interface RedirectAuth extends AuthBase {
  readonly connect: 'redirect';
  readonly instanceScoped?: boolean;
  readonly connectPicker?: 'kronaut';
  readonly loginHint?: true;
}

export interface ChatAuth extends AuthBase {
  readonly connect: 'chat';
  readonly instanceScoped?: never;
  readonly connectPicker?: never;
  readonly loginHint?: never;
}

export type ProviderAuth = RedirectAuth | ChatAuth;
export type ConnectPath = ProviderAuth['connect'];
