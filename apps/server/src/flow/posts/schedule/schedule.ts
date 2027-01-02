import { randomUUID } from 'node:crypto';
import { type ApprovalStatus, lateLimitOf, type Schedule, toDate } from '@kronaut/core';
import type { TenantDb } from '@kronaut/db';
import { sql } from 'kysely';
import type { Temporal } from 'temporal-polyfill';
import * as z from 'zod';
import { type AuditSource, auditActor } from '../../../access/audit/write.ts';
import {
  bumpPost,
  type CurrentPost,
  destinationRef,
  type LockedDestination,
} from '../../../access/post-access/locks.ts';
import { ExpectedVersion, InstantFields } from '../../../base/http/params.ts';
import type { ProviderRegistry } from '../../../base/providers/providers.ts';
import { recordPostSettlement } from '../../../identity/webhooks/events.ts';
import { enqueuePublish } from '../../../infrastructure/jobs/destination-jobs.ts';
import { ConsentBody } from '../../../policy/approval-policy/consent/consent-settings.ts';
import type { Binding } from '../../../policy/approval-policy/scheduling-permission/bindings.ts';
import {
  checkAfterFreeze,
  type Standing,
} from '../../../policy/approval-policy/scheduling-permission/scheduling.ts';
import { bindingColumns } from '../../../steps/approvals/binding.ts';
import { type DestinationUpdate, transition } from '../../../steps/publish/transition.ts';
import { discardPublishProgress, type ProgressReset } from '../draft/progress.ts';
import { checkKeptConsent, scheduleConsent, settleConsent } from './consent.ts';
import type { DamagedMedia } from './content.ts';
import { FRESH_PUBLISH, type Frozen } from './freeze.ts';
import { keepsPlannedTime, liveOf } from './live-rest.ts';
import { granted, type OnDenied } from './permission.ts';
import { RepeatInput } from './repeat.ts';
import { agreedResends, type KeptResend, ResendField } from './resend.ts';
import { auditScheduled, type ScheduleRecord } from './schedule-audit.ts';
import { notifyStandingUse } from './standing-use.ts';
import {
  draftTargets,
  earliest,
  freezeTargets,
  postSchedule,
  refuseOpenRequest,
  type Target,
  targetSchedules,
} from './targets.ts';

const WAITING = 'The post is waiting for approval.';

export const ScheduleCommon = {
  expectedVersion: ExpectedVersion,
  acknowledgedCodes: z
    .array(z.string().regex(/^[a-z_]{1,64}$/))
    .max(32)
    .optional(),
};

export const ConsentField = { consent: ConsentBody.optional() };

export const CONSENT_RULE =
  "A destination whose provider needs a person's consent (see the channel's live options) is sent only with a matching consent: the approver's, when an approval binds it, else consent from a session, keyed by destination id. Without one it is 422 preflight_failed setting_required at destinations.<n>.consent.<field>. An API key sending consent, or consent for a destination an approval binds, is 403 forbidden.";

export const ScheduleInput = z.discriminatedUnion('mode', [
  z.object({
    ...ScheduleCommon,
    ...ConsentField,
    ...ResendField,
    mode: z.literal('instant'),
    ...InstantFields,
    repeat: RepeatInput.optional(),
  }),
  z.strictObject({ ...ScheduleCommon, ...ConsentField, ...ResendField, mode: z.literal('asap') }),
  z.strictObject({ ...ScheduleCommon, ...ConsentField, ...ResendField, mode: z.literal('queue') }),
]);

type ScheduleBody = z.output<typeof ScheduleInput>;

export interface ScheduleRun extends Pick<AuditSource, 'via' | 'requestId'> {
  readonly providers: ProviderRegistry;
  readonly now: Temporal.Instant;
  readonly workspaceId: string;
  readonly locked: CurrentPost;
  readonly permission: Standing;
  readonly damaged: DamagedMedia;
  readonly rescheduled?: boolean;
  readonly onDenied?: OnDenied;
  readonly body: ScheduleBody;
  readonly only?: ReadonlySet<string>;
  readonly from?: ReadonlySet<string>;
  readonly kept?: ReadonlyMap<string, string>;
  readonly keptResends?: ReadonlyMap<string, KeptResend>;
  readonly resetProgress?: ProgressReset;
}

interface Slot {
  readonly schedule: Schedule;
  readonly version: number;
  readonly deadline: Temporal.Instant;
  readonly approval: ApprovalStatus;
  readonly binding: Binding | undefined;
  readonly standingId: string | undefined;
  readonly resendOf: string | undefined;
  readonly planned: boolean;
}

function plannedColumns(schedule: Schedule): DestinationUpdate {
  return {
    scheduled_local: schedule.local.toString(),
    scheduled_tz: schedule.tz,
    scheduled_at: toDate(schedule.at),
    tz_resolution: schedule.resolution,
    tzdb_version: process.versions.tz ?? null,
  };
}

function scheduledColumns(
  { locked }: ScheduleRun,
  f: Frozen,
  { schedule, version, deadline, approval, binding, standingId, resendOf, planned }: Slot,
): DestinationUpdate {
  return {
    ...FRESH_PUBLISH,
    ...bindingColumns(binding),
    standing_approval_id: standingId ?? null,
    resend_send_id: resendOf ?? null,
    frozen_at: sql<Date>`now()`,
    frozen_post_version: version,
    content_hash: f.proof.hash,
    content_hash_v: f.proof.v,
    frozen_signature: f.signature === null ? null : JSON.stringify(f.signature),
    agent_content: f.agentAuthored,
    brand_id_at_freeze: locked.brand_id,
    location_id_at_freeze: locked.location_id,
    ...(planned ? {} : plannedColumns(schedule)),
    run_at: toDate(schedule.at),
    deadline_at: toDate(deadline),
    approval_required: approval !== 'exempt',
    preflight: JSON.stringify(f.preflight),
    preflight_acked_codes: [...f.ackedCodes],
  };
}

interface Prepared {
  readonly targets: readonly Target[];
  readonly frozen: readonly Frozen[];
  readonly schedules: ReadonlyMap<string, Schedule>;
}

function keptBinding(run: ScheduleRun, { row }: Target): string | null {
  return run.kept?.get(row.id) ?? row.approval_request_id;
}

async function approvalFor(trx: TenantDb, run: ScheduleRun, prepared: Prepared) {
  const { targets, frozen, schedules } = prepared;
  const verdict = await checkAfterFreeze(trx, {
    before: run.permission,
    targets: targets.map((target) => ({
      id: target.row.id,
      accountId: target.row.social_account_id,
      kept: keptBinding(run, target),
      live: liveOf(target.row),
      needsConsent: run.providers.get(target.row.provider)?.manifest.consentSettings !== undefined,
    })),
    frozen,
    schedules,
    standingAllowed:
      run.body.mode === 'queue' || (run.body.mode === 'instant' && run.body.repeat === undefined),
  });
  return granted(verdict, run.onDenied);
}

async function scheduleTarget(
  trx: TenantDb,
  run: ScheduleRun,
  record: ScheduleRecord,
  target: { readonly row: LockedDestination; readonly frozen: Frozen; readonly slot: Slot },
): Promise<void> {
  const { workspaceId } = run;
  const { row, slot } = target;
  const { postId } = record.post;
  const { schedule, version, standingId, resendOf } = slot;
  await transition(trx, destinationRef(workspaceId, postId, row, version), {
    state: 'scheduled',
    reason: null,
    set: scheduledColumns(run, target.frozen, slot),
  });
  await enqueuePublish(trx, { workspaceId, id: row.id }, schedule.at);
  await auditScheduled(trx, record, row, {
    requestId: slot.binding?.requestId,
    standingId,
    resendOf,
  });
  if (standingId === undefined) return;
  await notifyStandingUse(trx, { workspaceId, postId, postVersion: version, row, standingId });
}

export async function scheduleLocked(
  trx: TenantDb,
  run: ScheduleRun,
  rows: readonly LockedDestination[],
): Promise<number> {
  const { workspaceId, locked, body, resetProgress = discardPublishProgress } = run;
  const postId = locked.id;
  const { principal } = run.permission.actor;
  const targets = draftTargets(rows, run);
  const consent = scheduleConsent(
    {
      providers: run.providers,
      workspaceId,
      principal,
      given: body.consent,
      kept: (target) => keptBinding(run, target),
    },
    targets,
  );
  await refuseOpenRequest(trx, workspaceId, postId, WAITING);
  const timing = { workspaceId, postId, now: run.now };
  const schedules = await targetSchedules(trx, timing, body, targets);
  const rest = targets.every(({ row }) => keepsPlannedTime(principal, row));
  const set = rest ? {} : postSchedule(body.mode, earliest(schedules));
  const version = await bumpPost(trx, workspaceId, postId, set);
  const frozen = await freezeTargets(trx, run, version, targets);
  await checkKeptConsent(trx, consent, frozen);
  const resends = await agreedResends(trx, workspaceId, frozen, {
    acknowledged: body.acknowledgeDuplicate,
    kept: run.keptResends,
  });
  const { approval, bindings, standing } = await approvalFor(trx, run, {
    targets,
    frozen,
    schedules,
  });
  await resetProgress(
    trx,
    workspaceId,
    targets.map(({ row }) => row.id),
  );
  const actor = await auditActor(trx, workspaceId, { principal, via: run.via });
  const record = {
    ...{ ctx: run, actor, post: { workspaceId, postId }, postVersion: version },
    policy: run.permission.effective,
    mode: body.mode,
    rescheduled: run.rescheduled ?? false,
    correlationId: randomUUID(),
  };
  for (const { row } of targets) {
    const f = frozen.find((candidate) => candidate.id === row.id);
    const schedule = schedules.get(row.id);
    if (f === undefined || schedule === undefined) {
      throw new Error(`destination ${row.id} was not frozen and timed`);
    }
    await scheduleTarget(trx, run, record, {
      row,
      frozen: f,
      slot: {
        schedule,
        version,
        approval,
        deadline: lateLimitOf(schedule.at),
        planned: keepsPlannedTime(principal, row),
        binding: bindings.get(row.id),
        standingId: standing.get(row.id),
        resendOf: resends.get(row.id),
      },
    });
  }
  await settleConsent(trx, consent, frozen, bindings);
  await recordPostSettlement(trx, workspaceId, postId);
  return version;
}
