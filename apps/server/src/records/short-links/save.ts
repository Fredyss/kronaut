import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import { authorizeWrite } from '../../base/http/caller/authorize-write.ts';
import { HttpError } from '../../base/http/errors.ts';
import type { RequestContext } from '../../base/http/request.ts';
import { shortenerBaseUrl, shortenerDomain, shortenerKey } from './input.ts';
import type { ShortenerProvider } from './shortener.ts';
import { type ShortenerSettings, shortenerSettings } from './store.ts';

export interface ShortenerConnect {
  readonly provider: ShortenerProvider;
  readonly baseUrl?: string | undefined;
  readonly domain?: string | null | undefined;
  readonly apiKey: string;
}

export interface ShortenerChange {
  readonly baseUrl?: string | undefined;
  readonly domain?: string | null | undefined;
  readonly apiKey?: string | undefined;
}

type Ctx = Pick<RequestContext, 'tenant' | 'session' | 'requestId' | 'now'>;
type Target = BrokerInput<'shortener.check'>;
type Refusal = Exclude<
  BrokerAnswer<'shortener.check'>['result'] | BrokerAnswer<'shortener.save'>['result'],
  'ok' | 'saved'
>;

function unprocessable(field: string, code: string, message: string): HttpError {
  return new HttpError('unprocessable', message, { details: [{ path: `body.${field}`, code }] });
}

const REFUSALS: Readonly<Record<Refusal, () => HttpError>> = {
  exists: () => new HttpError('conflict', 'The workspace already has a link shortener.'),
  not_found: () => new HttpError('not_found', 'The workspace has no link shortener.'),
  changed: () => new HttpError('conflict', 'The link shortener changed.'),
  key_required: () =>
    unprocessable('apiKey', 'api_key_required', 'A new base URL needs the API key again.'),
  unauthorized: () =>
    unprocessable('apiKey', 'shortener_unauthorized', 'The shortener refused the API key.'),
  unreachable: () =>
    unprocessable('baseUrl', 'shortener_unreachable', 'The shortener could not be reached.'),
};

function whoOf({ session, requestId }: Ctx) {
  if (session === null) throw new HttpError('internal', 'The route needs a session.');
  return { userId: session.userId, requestId };
}

// The check calls the shortener and can take seconds, so the person's rights are read again before the save.
async function checkAndSave(ctx: Ctx, broker: BrokerClient, target: Target): Promise<void> {
  const { workspaceId } = target;
  const check = await askBroker(broker, 'shortener.check', target);
  if (check.result !== 'ok') throw REFUSALS[check.result]();
  await ctx.tenant((trx) => authorizeWrite(trx, ctx, 'settings:write', workspaceId));
  const save = await askBroker(broker, 'shortener.save', { ...target, who: whoOf(ctx) });
  if (save.result !== 'saved') throw REFUSALS[save.result]();
}

export async function connectShortener(
  ctx: Ctx,
  broker: BrokerClient,
  workspaceId: string,
  body: ShortenerConnect,
): Promise<void> {
  await checkAndSave(ctx, broker, {
    workspaceId,
    provider: body.provider,
    baseUrl: shortenerBaseUrl(body.provider, body.baseUrl),
    domain: shortenerDomain(body.domain ?? null),
    apiKey: shortenerKey(body.apiKey),
    replaces: null,
  });
}

export async function readShortener(ctx: Ctx, workspaceId: string): Promise<ShortenerSettings> {
  const row = await ctx.tenant((trx) => shortenerSettings(trx, workspaceId));
  if (row === null) throw REFUSALS.not_found();
  return row;
}

export async function updateShortener(
  ctx: Ctx,
  broker: BrokerClient,
  workspaceId: string,
  body: ShortenerChange,
): Promise<void> {
  const row = await readShortener(ctx, workspaceId);
  const { baseUrl, domain, apiKey } = body;
  await checkAndSave(ctx, broker, {
    workspaceId,
    provider: row.provider,
    baseUrl: baseUrl === undefined ? row.base_url : shortenerBaseUrl(row.provider, baseUrl),
    domain: domain === undefined ? row.domain : shortenerDomain(domain),
    apiKey: apiKey === undefined ? null : shortenerKey(apiKey),
    replaces: { id: row.id, updatedAt: row.updated_at.toISOString() },
  });
}

export async function removeShortener(
  ctx: Ctx,
  broker: BrokerClient,
  workspaceId: string,
): Promise<void> {
  const input = { workspaceId, who: whoOf(ctx) };
  const { result } = await askBroker(broker, 'shortener.remove', input);
  if (result !== 'removed') throw REFUSALS[result]();
}
