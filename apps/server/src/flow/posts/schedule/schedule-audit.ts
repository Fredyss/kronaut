import type { TenantDb } from '@kronaut/db';
import { type DestinationAudit, writeDestinationAudit } from '../../../access/audit/write.ts';
import type { LockedDestination } from '../../../access/post-access/locks.ts';

export interface ScheduleRecord
  extends Required<
    Pick<DestinationAudit, 'ctx' | 'actor' | 'post' | 'postVersion' | 'policy' | 'correlationId'>
  > {
  readonly mode: string;
  readonly rescheduled: boolean;
}

export interface ScheduleCover {
  readonly requestId: string | undefined;
  readonly standingId: string | undefined;
  // The send a person agreed to repeat.
  readonly resendOf: string | undefined;
}

function sourceArgs({ requestId, standingId }: ScheduleCover) {
  if (standingId !== undefined) {
    return { approval_source: 'standing', standing_approval_id: standingId };
  }
  return { approval_source: requestId === undefined ? 'exempt' : 'request' };
}

export async function auditScheduled(
  trx: TenantDb,
  { mode, rescheduled, ...record }: ScheduleRecord,
  row: LockedDestination,
  cover: ScheduleCover,
): Promise<void> {
  await writeDestinationAudit(trx, {
    ...record,
    row,
    action: rescheduled ? 'destination.rescheduled' : 'destination.scheduled',
    errorCode: null,
    approvalRequestId: cover.requestId,
    args: {
      mode,
      ...sourceArgs(cover),
      ...(cover.resendOf === undefined ? {} : { resend_of: cover.resendOf }),
    },
  });
}
