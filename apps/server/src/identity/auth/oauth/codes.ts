import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import { hmacToken, randomToken } from '../../../base/crypto/crypto.ts';
import { GRANT_HASH_KEY_VERSION } from '../grant.ts';
import type { AccessIds } from '../grants/input.ts';

const CODE_PREFIX = 'kro_code_';
const CODE = /^kro_code_[A-Za-z0-9_-]{43}$/;
const CODE_SECONDS = 60;

export interface Consent {
  readonly workspaceId: string;
  readonly sponsorUserId: string;
  readonly clientId: string;
  readonly redirectUri: string;
  readonly codeChallenge: string;
  readonly resource: string;
  readonly scopes: readonly string[];
  readonly restricted: boolean;
  readonly access: AccessIds;
}

export function isCode(value: string): boolean {
  return CODE.test(value);
}

export function hashCode(key: Uint8Array, code: string): Buffer {
  return hmacToken(key, code);
}

// Allow stores the consent under a one-time code; the grant is created only when the code is redeemed (ADR-0088).
export async function storeCode(trx: TenantDb, key: Uint8Array, consent: Consent): Promise<string> {
  const code = randomToken(CODE_PREFIX);
  await trx
    .insertInto('oauth_codes')
    .values({
      workspace_id: consent.workspaceId,
      code_hash: hashCode(key, code),
      hash_key_version: GRANT_HASH_KEY_VERSION,
      client_id: consent.clientId,
      sponsor_user_id: consent.sponsorUserId,
      redirect_uri: consent.redirectUri,
      code_challenge: consent.codeChallenge,
      resource: consent.resource,
      scopes: [...consent.scopes],
      resource_scope: consent.restricted ? 'restricted' : 'workspace',
      brand_ids: [...consent.access.brandIds],
      location_ids: [...consent.access.locationIds],
      account_ids: [...consent.access.accountIds],
      expires_at: sql<Date>`now() + make_interval(secs => ${CODE_SECONDS})`,
    })
    .execute();
  await sql`select oauth_client_consented(${consent.clientId})`.execute(trx);
  return code;
}
