import type {
  BaseContext,
  ProviderFailure,
  ProviderHttpRequest,
  ProviderHttpResponse,
  StepEffect,
} from '@kronaut/core';
import type { Temporal } from 'temporal-polyfill';
import type * as z from 'zod';
import { readJson, send } from './http.ts';

export type BodyFailure = (
  response: Pick<ProviderHttpResponse, 'status' | 'headers'>,
  text: string,
  effect: StepEffect,
  now: Temporal.Instant,
) => ProviderFailure;

export interface CallRequest {
  readonly url: string | URL;
  readonly init?: ProviderHttpRequest;
}

export interface JsonRequest<T> extends CallRequest {
  readonly schema: z.ZodType<T>;
}

export function isSuccess(status: number): boolean {
  return status >= 200 && status <= 299;
}

export async function bodyText(response: Pick<ProviderHttpResponse, 'text'>): Promise<string> {
  try {
    return await response.text();
  } catch {
    return '';
  }
}

export async function readFailure(
  response: ProviderHttpResponse,
  effect: StepEffect,
  now: Temporal.Instant,
  failure: BodyFailure,
): Promise<ProviderFailure> {
  return failure(response, await bodyText(response), effect, now);
}

export async function callOk(
  ctx: BaseContext,
  effect: StepEffect,
  request: CallRequest,
  failure: BodyFailure,
): Promise<ProviderHttpResponse> {
  const response = await send(ctx, effect, request.url, request.init);
  if (isSuccess(response.status)) return response;
  throw await readFailure(response, effect, ctx.now(), failure);
}

export async function callJson<T>(
  ctx: BaseContext,
  effect: StepEffect,
  request: JsonRequest<T>,
  failure: BodyFailure,
): Promise<T> {
  const response = await callOk(ctx, effect, request, failure);
  return readJson(response, request.schema, effect);
}
