import type { ApiError, ApiErrorCode } from '@kronaut/contract';
import { type Client, createClient, createConfig } from './gen/client/index.ts';
import type { ClientOptions } from './gen/types.gen.ts';

export type { ApiError, ApiErrorCode } from '@kronaut/contract';
export type { Client } from './gen/client/index.ts';
export * from './gen/index.ts';

const FALLBACK_CODES: Readonly<Record<number, ApiErrorCode>> = {
  400: 'invalid_request',
  401: 'unauthenticated',
  403: 'forbidden',
  404: 'not_found',
  409: 'conflict',
  413: 'payload_too_large',
  415: 'unsupported_media_type',
  422: 'unprocessable',
  428: 'idempotency_key_required',
  429: 'rate_limited',
  503: 'unavailable',
};

export class ApiRequestError extends Error {
  readonly status: number;
  readonly body: ApiError;
  readonly retryAfterSeconds: number | null;

  constructor(status: number, body: ApiError, retryAfterSeconds: number | null = null) {
    super(body.error.message === '' ? body.error.code : body.error.message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.body = body;
    this.retryAfterSeconds = retryAfterSeconds;
  }

  get code(): string {
    return this.body.error.code;
  }
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null;
}

type ApiErrorDetail = NonNullable<ApiError['error']['details']>[number];

function isDetail(value: unknown): value is ApiErrorDetail {
  if (!isRecord(value)) return false;
  const { path, code, limit, character } = value;
  return (
    typeof path === 'string' &&
    typeof code === 'string' &&
    (limit === undefined || typeof limit === 'number') &&
    (character === undefined || typeof character === 'string')
  );
}

function detailOf({ path, code, limit, character }: ApiErrorDetail): ApiErrorDetail {
  return {
    path,
    code,
    ...(limit === undefined ? {} : { limit }),
    ...(character === undefined ? {} : { character }),
  };
}

export function isApiError(value: unknown): value is ApiError {
  if (!isRecord(value) || !isRecord(value.error)) return false;
  const { code, message, requestId, details } = value.error;
  return (
    typeof code === 'string' &&
    typeof message === 'string' &&
    (requestId === undefined || typeof requestId === 'string') &&
    (details === undefined || (Array.isArray(details) && details.every(isDetail)))
  );
}

function secondsOf(retryAfter: string | null): number | null {
  return retryAfter !== null && /^\d{1,9}$/.test(retryAfter) ? Number(retryAfter) : null;
}

export function toApiRequestError(
  raw: unknown,
  status: number,
  retryAfterSeconds: number | null = null,
): ApiRequestError {
  if (raw instanceof ApiRequestError) return raw;
  if (isApiError(raw)) {
    const { code, message, requestId, details } = raw.error;
    const error = {
      code,
      message,
      ...(requestId === undefined ? {} : { requestId }),
      ...(details === undefined ? {} : { details: details.map(detailOf) }),
    };
    return new ApiRequestError(status, { error }, retryAfterSeconds);
  }
  const code = status === 0 ? 'unavailable' : (FALLBACK_CODES[status] ?? 'internal');
  return new ApiRequestError(status, { error: { code, message: '' } }, retryAfterSeconds);
}

export async function isReachable(url: string, withinMs: number): Promise<boolean> {
  try {
    const signal = AbortSignal.timeout(withinMs);
    await globalThis.fetch(url, { method: 'HEAD', mode: 'no-cors', signal });
    return true;
  } catch {
    return false;
  }
}

export interface ApiClientOptions {
  readonly baseUrl?: string;
  readonly fetch?: typeof globalThis.fetch;
}

export function createApiClient(options: ApiClientOptions = {}): Client {
  const client = createClient(
    createConfig<ClientOptions>({
      baseUrl: options.baseUrl ?? '',
      credentials: 'same-origin',
      throwOnError: true,
      fetch: options.fetch ?? ((input, init) => globalThis.fetch(input, init)),
    }),
  );
  client.interceptors.error.use((error, response) =>
    toApiRequestError(
      error,
      response?.status ?? 0,
      secondsOf(response?.headers.get('Retry-After') ?? null),
    ),
  );
  return client;
}
