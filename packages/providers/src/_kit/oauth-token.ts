import { type BaseContext, ProviderFailure, type ProviderHttpResponse } from '@kronaut/core';
import { send } from './http.ts';

export function appSecret(value: string | undefined, missing = 'client_secret_missing'): string {
  if (value !== undefined && value !== '') return value;
  throw new ProviderFailure({ kind: 'app_config', code: missing });
}

export function splitScopes(
  scope: string | undefined,
  separator: string | RegExp = ' ',
): readonly string[] {
  return (scope ?? '').split(separator).filter((entry) => entry !== '');
}

export function basicAuth(clientId: string, clientSecret: string): string {
  return `Basic ${Buffer.from(`${clientId}:${clientSecret}`, 'utf8').toString('base64')}`;
}

export function postForm(
  ctx: BaseContext,
  url: string,
  form: Record<string, string>,
  authorization?: string,
): Promise<ProviderHttpResponse> {
  return send(ctx, 'private', url, {
    method: 'POST',
    headers: {
      ...(authorization === undefined ? {} : { Authorization: authorization }),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(form).toString(),
  });
}
