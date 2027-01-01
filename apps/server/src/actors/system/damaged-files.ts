import type { Actor, TenantDb } from '@kronaut/db';
import * as z from 'zod';
import { CRON_TASKS } from '../../infrastructure/jobs/cron-tasks.ts';
import { type SweepDeps, visitWorkspaces } from '../../infrastructure/jobs/workspace-sweep.ts';
import { LEFT, type Left, mediaEncryption } from '../../infrastructure/media-keys/media-keys.ts';
import { countDamaged } from '../../records/original-availability/damaged-count.ts';
import type { CronStatus } from './status.ts';

const SYSTEM: Actor = { kind: 'system' };
const KINDS = ['original', 'thumbnail', 'logo'] as const;

const DamagedFilesSchema = z.object({
  kind: z.enum(KINDS),
  files: z.number().int(),
  workspaces: z.number().int(),
  since: z.iso.datetime(),
});

const DamagedSchema = z.array(DamagedFilesSchema);

const EncryptedSchema = z.object({ waitsFor: z.enum(LEFT).nullable().default(null) });

export const StoredFilesSchema = z.object({
  look: z.enum(['never', 'running', 'failed', 'ok']),
  damaged: DamagedSchema,
  mediaKey: z.number().int().nullable(),
  encrypted: z.boolean(),
  // Why not, once every file had its turn.
  waitsFor: z.enum(LEFT).nullable(),
});

type DamagedFiles = z.output<typeof DamagedFilesSchema>;
type StoredFiles = z.output<typeof StoredFilesSchema>;

// The run's own record keeps the counts, so the page needs no function that reads the rows of every workspace.
export async function countDamagedFiles(deps: SweepDeps): Promise<string> {
  const counts = new Map<string, { files: number; workspaces: number; since: number }>();
  const walk = { task: CRON_TASKS.damagedFiles, closed: 'visit' } as const;
  const failed = await visitWorkspaces(deps, walk, async (workspaceId) => {
    const found = await deps.db.withTenant(workspaceId, SYSTEM, (trx) =>
      countDamaged(trx, workspaceId),
    );
    for (const { kind, files, since } of found) {
      const before = counts.get(kind) ?? { files: 0, workspaces: 0, since: Infinity };
      counts.set(kind, {
        files: before.files + files,
        workspaces: before.workspaces + 1,
        since: Math.min(before.since, since.getTime()),
      });
    }
  });
  if (failed > 0) throw new Error(`${failed} workspaces could not be counted`);
  const damaged = KINDS.flatMap((kind) => {
    const count = counts.get(kind);
    return count === undefined
      ? []
      : [{ kind, ...count, since: new Date(count.since).toISOString() }];
  });
  return JSON.stringify(damaged satisfies DamagedFiles[]);
}

async function lastCount(trx: TenantDb): Promise<DamagedFiles[] | null> {
  const row = await trx
    .selectFrom('cron_runs')
    .select('detail')
    .where('task', '=', CRON_TASKS.damagedFiles)
    .where('outcome', '=', 'ok')
    .orderBy('started_at', 'desc')
    .limit(1)
    .executeTakeFirst();
  return row === undefined ? null : DamagedSchema.parse(JSON.parse(row.detail ?? '[]'));
}

async function encryptionWaitsFor(trx: TenantDb): Promise<Left | null> {
  const row = await trx
    .selectFrom('cron_runs')
    .select(['outcome', 'detail'])
    .where('task', '=', CRON_TASKS.mediaEncrypt)
    .where('outcome', 'is not', null)
    .orderBy('started_at', 'desc')
    .limit(1)
    .executeTakeFirst();
  if (row?.outcome !== 'ok') return null;
  return EncryptedSchema.parse(JSON.parse(row.detail ?? '{}')).waitsFor;
}

const failedOrLate = (run: CronStatus | undefined) =>
  run === undefined || run.outcome === 'error' || run.stale;

export async function storedFiles(
  trx: TenantDb,
  cron: readonly CronStatus[],
): Promise<StoredFiles> {
  const damaged = await lastCount(trx);
  const check = cron.find((run) => run.task === CRON_TASKS.mediaCheck);
  const count = cron.find((run) => run.task === CRON_TASKS.damagedFiles);
  const look = (): StoredFiles['look'] => {
    if (damaged === null || check?.startedAt === null) return 'never';
    if (failedOrLate(check) || failedOrLate(count)) return 'failed';
    return check?.outcome === 'ok' ? 'ok' : 'running';
  };
  const encryption = await mediaEncryption(trx);
  return {
    look: look(),
    damaged: damaged ?? [],
    ...encryption,
    waitsFor: encryption.encrypted ? null : await encryptionWaitsFor(trx),
  };
}
