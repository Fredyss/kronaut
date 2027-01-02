import type { Temporal } from 'temporal-polyfill';
import type { ProviderHttp } from './provider-http.ts';

export interface ProviderLogger {
  debug(fields: Record<string, unknown>, msg: string): void;
  info(fields: Record<string, unknown>, msg: string): void;
  warn(fields: Record<string, unknown>, msg: string): void;
  error(fields: Record<string, unknown>, msg: string): void;
}

export type Jwk = Readonly<Record<string, unknown>>;

export interface ClientSigningKey {
  readonly id: string;
  readonly kid: string;
  readonly alg: 'ES256';
  readonly privateJwk: Jwk;
}

export interface ProviderApp {
  readonly clientId: string;
  readonly clientSecret?: string;
  readonly botToken?: string;
  readonly publicBaseUrl: string;
  readonly signingKey?: ClientSigningKey;
  readonly publishedKeys?: readonly Jwk[];
  readonly instanceHost?: string;
}

export interface ProviderDns {
  txt(name: string): Promise<readonly string[]>;
}

export interface BaseContext {
  readonly http: ProviderHttp;
  readonly dns?: ProviderDns;
  readonly logger: ProviderLogger;
  readonly signal: AbortSignal;
  now(): Temporal.Instant;
}

export interface CoverRef {
  readonly id: string;
  readonly sha256: string;
  readonly mime: string;
  readonly bytes: number;
  readonly aiGenerated: boolean;
  readonly atMs?: number;
}

export interface Account {
  readonly providerAccountId: string;
  readonly handle?: string;
}

export interface CoverContext extends BaseContext {
  picture(): Promise<Uint8Array>;
  // Right before the picture is sent. From then on the network may have it, whatever the answer says.
  begin(): Promise<void>;
}

export interface CoverInput<C> {
  readonly account: Account;
  readonly credentials: C;
  readonly app: ProviderApp;
  readonly remoteId: string;
  readonly liveSince: Temporal.Instant;
  readonly cover: CoverRef;
}

export type CoverOutcome =
  | { readonly kind: 'set' | 'processing' }
  // The network's last word on the video itself.
  | { readonly kind: 'no_video'; readonly why: 'failed' | 'rejected' | 'gone' }
  // Its last word on the cover.
  | { readonly kind: 'refused'; readonly why: 'not_allowed' | 'picture' };
