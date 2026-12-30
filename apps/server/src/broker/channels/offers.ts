import { type ConnectedAccount, MAX_CONNECT_ACCOUNTS } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { withoutSecrets } from '../../base/broker/secrets.ts';
import { inWorkspace, type NetworkDeps } from '../../broker-steps/network/deps.ts';
import { appStillActive } from './deps.ts';
import {
  keepPending,
  newToken,
  type PendingConnect,
  type PendingRef,
  readPending,
  takePending,
} from './pending.ts';
import { persistConnections } from './persist.ts';

type Account = ConnectedAccount<unknown>;
type OfferInput = BrokerInput<'channel.connect_candidates'>;

const instant = z.string().transform((value, ctx) => {
  try {
    return Temporal.Instant.from(value);
  } catch {
    ctx.addIssue({ code: 'custom', message: 'not an instant' });
    return z.NEVER;
  }
});

const ShownSchema = z.object({
  providerAccountId: z.string().min(1),
  accountKind: z.string(),
  handle: z.string().optional(),
  displayName: z.string(),
  profileUrl: z.string().optional(),
  subjectId: z.string().optional(),
  capabilities: z.record(z.string(), z.unknown()).optional(),
  grantedScopes: z.array(z.string()),
  accessExpiresAt: instant.optional(),
  refreshExpiresAt: instant.optional(),
});

const OfferSchema = z.object({
  accounts: z.array(z.object({ shown: ShownSchema, credentials: z.unknown() })),
});

export type Offer = Omit<PendingConnect, 'step' | 'sessionHash' | 'content'> & {
  readonly accounts: readonly Account[];
};

// The names and links come from the network, which could repeat a secret in them. They are kept apart from the
// credentials, so that opening the offer doesn't take the names for secrets.
function presentable({ credentials, ...shown }: Account) {
  return { shown: withoutSecrets(shown), credentials };
}

export async function offer(deps: NetworkDeps, { accounts, ...found }: Offer): Promise<string> {
  const offerId = newToken();
  const content = { accounts: accounts.map(presentable) };
  await inWorkspace(deps, found.workspaceId, (trx) =>
    keepPending(trx, deps, offerId, { ...found, step: 'choice', sessionHash: null, content }),
  );
  return offerId;
}

function refOf({ workspaceId, offerId }: OfferInput): PendingRef {
  return { step: 'choice', workspaceId, token: offerId };
}

function offerOf(pending: PendingConnect | null, { who }: OfferInput): Offer | null {
  if (pending === null || pending.userId !== who.userId) return null;
  const { accounts } = OfferSchema.parse(pending.content);
  return {
    ...pending,
    accounts: accounts.map(({ shown, credentials }) => ({ ...shown, credentials }) as Account),
  };
}

export async function candidates(
  deps: NetworkDeps,
  input: BrokerInput<'channel.connect_candidates'>,
): Promise<BrokerAnswer<'channel.connect_candidates'>> {
  const found = offerOf(
    await inWorkspace(deps, input.workspaceId, (trx) => readPending(trx, deps, refOf(input))),
    input,
  );
  if (found === null) return { kind: 'not_found' };
  const items = found.accounts.map((account) => ({
    id: account.providerAccountId,
    displayName: account.displayName,
    handle: account.handle ?? null,
  }));
  return { kind: 'candidates', provider: found.provider, items };
}

function pickedFrom(
  accounts: readonly Account[],
  wanted: BrokerInput<'channel.connect_pick'>['accounts'],
): readonly Account[] | null {
  if (wanted === 'all') return accounts.length > MAX_CONNECT_ACCOUNTS ? null : accounts;
  const offered = new Map(accounts.map((account) => [account.providerAccountId, account]));
  const picked = [...new Set(wanted)].map((id) => offered.get(id));
  return picked.every((account) => account !== undefined) ? picked : null;
}

async function connect(
  trx: TenantDb,
  deps: NetworkDeps,
  { found, accounts, requestId }: ConnectPicked,
): Promise<string[]> {
  const entry = deps.providers.get(found.provider);
  if (entry === undefined) throw new Error('the offer names an unknown network');
  const { workspaceId, userId, provider, providerAppId, clientKeyId } = found;
  const credentialKind = entry.manifest.auth.kind;
  const target = { workspaceId, userId, provider, providerAppId, clientKeyId, credentialKind };
  return await persistConnections(trx, deps.keyring, { ...target, requestId }, accounts);
}

interface ConnectPicked {
  readonly found: Offer;
  readonly accounts: readonly Account[];
  readonly requestId: string;
}

// A refused pick leaves the offer as it is until it expires.
export async function pick(
  deps: NetworkDeps,
  input: BrokerInput<'channel.connect_pick'>,
): Promise<BrokerAnswer<'channel.connect_pick'>> {
  return await inWorkspace(deps, input.workspaceId, async (trx) => {
    const found = offerOf(await readPending(trx, deps, refOf(input)), input);
    if (found === null) return { kind: 'not_found' };
    const accounts = pickedFrom(found.accounts, input.accounts);
    if (accounts === null) return { kind: 'not_offered' };
    if (!(await appStillActive(trx, found.providerAppId))) return { kind: 'app_config' };
    if ((await takePending(trx, deps, refOf(input))) === null) return { kind: 'not_found' };
    const { requestId } = input.who;
    return {
      kind: 'connected',
      accountIds: await connect(trx, deps, { found, accounts, requestId }),
    };
  });
}

export async function discard(
  deps: NetworkDeps,
  input: BrokerInput<'channel.connect_discard'>,
): Promise<BrokerAnswer<'channel.connect_discard'>> {
  return await inWorkspace(deps, input.workspaceId, async (trx) => {
    const found = offerOf(await readPending(trx, deps, refOf(input)), input);
    if (found === null) return { discarded: false };
    return { discarded: (await takePending(trx, deps, refOf(input))) !== null };
  });
}
