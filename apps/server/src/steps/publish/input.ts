import { type ValidationIssue, validate, validateSettings } from '@kronaut/compose';
import type {
  PostTypeSpec,
  ProviderApp,
  ProviderState,
  PublishInput,
  PublishItem,
} from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import type { ProviderEntry } from '../../base/providers/providers.ts';
import { openAccountCall } from '../../infrastructure/credentials/provider-call.ts';
import {
  draftItems,
  publishItems,
  type ResolvedDestination,
} from '../../records/frozen-content/snapshot.ts';
import type { CurrentInput } from './chain.ts';
import type { PublishDeps } from './task.ts';

export interface InputAccount {
  readonly id: string;
  readonly provider_app_id: string;
  readonly provider_account_id: string;
  readonly handle: string | null;
  readonly capabilities?: unknown;
}

export type Prepared =
  | { readonly kind: 'fail'; readonly code: string; readonly message: string | null }
  | { readonly kind: 'no_credential' }
  | {
      readonly kind: 'ready';
      readonly items: readonly PublishItem[];
      readonly postType: PostTypeSpec;
      readonly settings: unknown;
      readonly credential: { readonly id: string; readonly version: number };
      readonly credentials: unknown;
      readonly app: ProviderApp;
    };

export type Ready = Extract<Prepared, { kind: 'ready' }>;

export interface InputParts {
  readonly destinationId: string;
  readonly attemptNo: number;
  readonly publishType: string;
  readonly account: InputAccount;
  readonly ready: Ready;
  readonly current: CurrentInput;
  readonly state: unknown;
  readonly consent?: unknown;
}

function providerState(value: unknown): ProviderState {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as ProviderState)
    : {};
}

function unacked(
  acked: ReadonlySet<string> | null,
  issues: () => readonly ValidationIssue[],
): string | undefined {
  if (acked === null) return undefined;
  return issues().find((candidate) => !acked.has(candidate.code))?.code;
}

export async function prepareInput(
  deps: Pick<PublishDeps, 'keyring' | 'publicBaseUrl'>,
  trx: TenantDb,
  options: {
    readonly workspaceId: string;
    readonly publishType: string;
    readonly account: InputAccount;
    readonly entry: ProviderEntry;
    readonly resolved: ResolvedDestination;
    readonly acked: ReadonlySet<string> | null;
  },
): Promise<Prepared> {
  const { account, entry, resolved } = options;
  const fail = (code: string, message: string | null = null): Prepared => ({
    kind: 'fail',
    code,
    message,
  });
  const items = publishItems(resolved);
  const { acked } = options;
  const issue = unacked(acked, () =>
    validate(entry.manifest, options.publishType, draftItems(resolved), account.capabilities),
  );
  if (issue !== undefined) return fail('preflight_invalid', issue);
  const postType = entry.manifest.postTypes.find((spec) => spec.id === options.publishType);
  if (postType === undefined) return fail('preflight_invalid', 'unknown_post_type');
  const settings = entry.manifest.settings.safeParse(resolved.destination.settings);
  if (!settings.success) return fail('preflight_invalid', 'settings_invalid');
  const missing = unacked(acked, () => validateSettings(entry.manifest, settings.data));
  if (missing !== undefined) return fail('preflight_invalid', missing);

  const call = await openAccountCall(trx, deps, {
    workspaceId: options.workspaceId,
    account,
    kind: entry.manifest.auth.kind,
  });
  if (call === 'no_credential') return { kind: 'no_credential' };
  if (call === 'no_app') throw new Error('social account has no provider app');
  const { app, credentials } = call.input((value) => entry.runtime.parseCredentials(value));
  return {
    kind: 'ready',
    items,
    postType,
    settings: settings.data,
    credential: call.fence,
    credentials,
    app,
  };
}

export function publishInput(parts: InputParts): PublishInput<unknown, unknown> {
  const { account, ready, current } = parts;
  return {
    destinationId: parts.destinationId,
    attemptNo: parts.attemptNo,
    postType: parts.publishType,
    account: {
      providerAccountId: account.provider_account_id,
      ...(account.handle === null ? {} : { handle: account.handle }),
    },
    credentials: ready.credentials,
    app: ready.app,
    settings: ready.settings,
    ...(parts.consent === undefined ? {} : { consent: parts.consent }),
    items: [current.item],
    ...(current.chain.length === 0 ? {} : { chain: current.chain }),
    state: providerState(parts.state),
  };
}
