import { createHmac, timingSafeEqual } from 'node:crypto';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import type { BrokerAnswer, BrokerInput } from '../../base/broker/actions.ts';
import { takesMetaCallbacks } from '../../base/providers/meta-callbacks.ts';
import { loadProviderApp } from '../../infrastructure/credentials/credential-store.ts';
import type { MetaDeps } from './apply.ts';

const BASE64URL = /^[A-Za-z0-9_-]+={0,2}$/;
const ALGORITHM = 'HMAC-SHA256';
const DECODER = new TextDecoder('utf-8', { fatal: true });
const SECRET_TTL_MS = 1_000;

const PayloadSchema = z.looseObject({
  algorithm: z.string(),
  user_id: z.string().min(1).max(256),
});

function payloadUserId(encoded: string): string | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(DECODER.decode(Buffer.from(encoded, 'base64url')));
  } catch {
    return null;
  }
  const payload = PayloadSchema.safeParse(parsed);
  if (!payload.success || payload.data.algorithm.toUpperCase() !== ALGORITHM) return null;
  return payload.data.user_id;
}

function signedUserId(signedRequest: string, secret: string): string | null {
  const dot = signedRequest.indexOf('.');
  if (dot < 1) return null;
  const encodedSignature = signedRequest.slice(0, dot);
  const encodedPayload = signedRequest.slice(dot + 1);
  if (!BASE64URL.test(encodedSignature) || !BASE64URL.test(encodedPayload)) return null;
  const signature = Buffer.from(encodedSignature, 'base64url');
  const expected = createHmac('sha256', secret).update(encodedPayload, 'utf8').digest();
  if (signature.length !== expected.length || !timingSafeEqual(signature, expected)) return null;
  return payloadUserId(encodedPayload);
}

async function usableAppId(trx: TenantDb, provider: string): Promise<string | null> {
  const rows = await trx
    .selectFrom('provider_apps')
    .select('id')
    .where('provider', '=', provider)
    .where('status', '<>', 'disabled')
    .where('instance_host', '=', '')
    .where('workspace_id', 'is', null)
    .limit(2)
    .execute();
  const [only] = rows;
  return rows.length === 1 && only !== undefined ? only.id : null;
}

async function appSecret(deps: MetaDeps, provider: string): Promise<string | null> {
  const { db, keyring, publicBaseUrl } = deps;
  const stored = await db.withActor({ kind: 'system' }, async (trx) => {
    const id = await usableAppId(trx, provider);
    return id === null ? null : await loadProviderApp(trx, keyring, { id }, { publicBaseUrl });
  });
  return stored === null || stored.status === 'disabled' ? null : (stored.app.clientSecret ?? null);
}

// Anyone can send a callback, so a flood of forged ones opens the secret once a second at most. Keeping it longer
// would refuse real callbacks after the secret is replaced.
export function signedRequestVerifier(deps: MetaDeps) {
  const kept = new Map<string, { readonly secret: Promise<string | null>; readonly at: number }>();

  function secretFor(provider: string): Promise<string | null> {
    const hit = kept.get(provider);
    if (hit !== undefined && performance.now() - hit.at < SECRET_TTL_MS) return hit.secret;
    const secret = appSecret(deps, provider);
    kept.set(provider, { secret, at: performance.now() });
    return secret;
  }

  return async ({
    provider,
    signedRequest,
  }: BrokerInput<'meta.verify'>): Promise<BrokerAnswer<'meta.verify'>> => {
    const secret = takesMetaCallbacks(provider) ? await secretFor(provider) : null;
    const subjectId = secret === null ? null : signedUserId(signedRequest, secret);
    return subjectId === null ? { kind: 'invalid' } : { kind: 'valid', subjectId };
  };
}
