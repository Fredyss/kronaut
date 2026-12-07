import type {
  BaseContext,
  ConnectedAccount,
  ConnectFinishInput,
  ConnectStart,
  ConnectStartInput,
} from '@kronaut/core';
import * as z from 'zod';
import { permanent } from '../_kit/meta-graph.ts';
import { appSecret } from '../_kit/oauth-token.ts';
import { callApi } from './api.ts';
import { AUTHORIZE_URL, issued, requestToken, SCOPES, type TiktokCredentials } from './oauth.ts';

const userInfo = z.looseObject({
  user: z.looseObject({
    open_id: z.string().min(1),
    display_name: z.string().optional(),
  }),
});

export async function connectStart(
  _ctx: BaseContext,
  input: ConnectStartInput,
): Promise<ConnectStart> {
  appSecret(input.app.clientSecret);
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set('client_key', input.app.clientId);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', SCOPES.join(','));
  url.searchParams.set('redirect_uri', input.redirectUri);
  url.searchParams.set('state', input.state);
  return { authorizationUrl: url.toString(), pending: {} };
}

function callbackCode(params: Readonly<Record<string, string>>): string {
  if (params.error !== undefined) throw permanent('authorization_denied');
  const code = params.code ?? '';
  if (code === '') throw permanent('code_missing');
  return code;
}

async function displayName(ctx: BaseContext, token: string, openId: string): Promise<string> {
  const { user } = await callApi(ctx, 'none', {
    path: '/user/info/',
    token,
    query: 'fields=open_id,display_name',
    schema: userInfo,
  });
  if (user.open_id !== openId) throw permanent('account_mismatch');
  const name = user.display_name?.trim() ?? '';
  return name === '' ? openId : name;
}

export async function connectFinish(
  ctx: BaseContext,
  input: ConnectFinishInput,
): Promise<readonly ConnectedAccount<TiktokCredentials>[]> {
  const code = callbackCode(input.params);
  const token = await requestToken(
    ctx,
    {
      clientKey: input.app.clientId,
      clientSecret: appSecret(input.app.clientSecret),
      form: { code, grant_type: 'authorization_code', redirect_uri: input.redirectUri },
    },
    'code_exchange_failed',
  );
  const credentials = issued(ctx, token);
  if (!SCOPES.every((scope) => credentials.grantedScopes.includes(scope)))
    throw permanent('scope_missing');
  return [
    {
      ...credentials,
      providerAccountId: token.open_id,
      accountKind: 'account',
      displayName: await displayName(ctx, token.access_token, token.open_id),
    },
  ];
}
