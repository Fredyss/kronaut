import type { Principal } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { HttpError } from '../../../base/http/errors.ts';
import { unprocessable } from '../../../base/http/issues.ts';
import { openSends } from '../../../records/sends/open.ts';
import type { Frozen } from './freeze.ts';

export const ResendField = { acknowledgeDuplicate: z.boolean().optional() };

export const RESEND_RULE =
  'A destination with a part that may already be live is sent again only with acknowledgeDuplicate from a session (422 duplicate_risk without it); an API key sending that field is 403 forbidden.';

export const duplicateRisk = () =>
  unprocessable([{ path: 'body.acknowledgeDuplicate', code: 'duplicate_risk' }]);

export function refuseKeyAcknowledgement(
  principal: Principal | null,
  acknowledged: boolean | undefined,
): void {
  if (acknowledged === undefined || principal?.kind === 'user') return;
  throw new HttpError(
    'forbidden',
    'Only a person signed in can acknowledge a possible duplicate; an API key cannot.',
  );
}

// What a person agreed to before the time was moved. It holds while the content stays the same.
export interface KeptResend {
  readonly sendId: string;
  readonly contentHash: Buffer;
}

// Names for each destination the one send its schedule may repeat (ADR-0108). The broker repeats no other.
export async function agreedResends(
  trx: TenantDb,
  workspaceId: string,
  frozen: readonly Frozen[],
  agreed: {
    readonly acknowledged: boolean | undefined;
    readonly kept: ReadonlyMap<string, KeptResend> | undefined;
  },
): Promise<ReadonlyMap<string, string>> {
  const open = await openSends(
    trx,
    workspaceId,
    frozen.map(({ id }) => id),
  );
  for (const { id, proof } of frozen) {
    const sendId = open.get(id);
    if (sendId === undefined || agreed.acknowledged === true) continue;
    const kept = agreed.kept?.get(id);
    if (kept?.sendId !== sendId || !kept.contentHash.equals(proof.hash)) throw duplicateRisk();
  }
  return open;
}
