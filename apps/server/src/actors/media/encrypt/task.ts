import type { Actor } from '@kronaut/db';
import type { Task } from 'graphile-worker';
import * as z from 'zod';
import { recordCronRun } from '../../../infrastructure/jobs/cron-run.ts';
import { CRON_LIMIT_MS, CRON_TASKS } from '../../../infrastructure/jobs/cron-tasks.ts';
import {
  enqueueDamagedCount,
  enqueueMediaEncrypt,
  type MediaEncryptRun,
} from '../../../infrastructure/jobs/media-jobs.ts';
import type { Encrypting } from '../../../infrastructure/media-keys/media-folder.ts';
import {
  encryptedVersion,
  recordEncrypted,
} from '../../../infrastructure/media-keys/media-keys.ts';
import type { FolderDeps } from '../check/folder.ts';
import { whatIsLeft } from './left.ts';
import { encryptFiles } from './walk.ts';

const SYSTEM: Actor = { kind: 'system' };
const DONE = JSON.stringify({ done: true });

const PayloadSchema = z.object({
  from: z.object({ workspaceId: z.string(), key: z.string() }).nullable().default(null),
  version: z.number().optional(),
  failed: z.string().optional(),
}) satisfies z.ZodType<MediaEncryptRun>;

export interface MediaEncryptDeps extends FolderDeps {
  readonly encrypting: Encrypting;
  readonly limitMs?: number;
}

async function end(deps: MediaEncryptDeps, detail: string, signal: AbortSignal): Promise<string> {
  const { db, encrypting } = deps;
  const left = await whatIsLeft(deps, encrypting.holdsPlain, signal);
  if (left !== null) return JSON.stringify({ waitsFor: left, ...JSON.parse(detail) });
  await recordEncrypted(db, encrypting.version);
  await encrypting.tellMediaServer();
  return DONE;
}

async function runOnce(
  deps: MediaEncryptDeps,
  given: MediaEncryptRun,
  signal: AbortSignal,
): Promise<string> {
  const { version } = deps.encrypting;
  const reached = (await encryptedVersion(deps.db)) ?? 0;
  // Another process is on a newer key already.
  if (reached > version) return DONE;
  // A plain file, or one under an older key, can still turn up when somebody puts files back.
  const which = reached === version ? 'behind' : 'all';
  // With a key that came since, the files before that place are due again.
  const run = given.version === version ? given : { from: null };
  const { next, failed, detail } = await encryptFiles(deps, { from: run.from, which }, signal);
  const reason = failed ?? run.failed;
  await deps.db.withActor(SYSTEM, async (trx) => {
    if (next !== null) await enqueueMediaEncrypt(trx, { from: next, version, failed: reason });
    await enqueueDamagedCount(trx);
  });
  if (reason !== undefined) throw new Error(reason);
  return next === null && which === 'all' ? await end(deps, detail, signal) : detail;
}

// Encrypts the files from before, and moves files to a new key version (PRD-020). It shares its queue with the other
// jobs that read all files, and goes on at the end of that queue after an hour. It runs again every day and after each
// start. Once every file has the newest version, it reads only the first bytes of each.
export function mediaEncryptTask(deps: MediaEncryptDeps): Task {
  return async (payload, { abortSignal }) => {
    const given = PayloadSchema.parse(payload ?? {});
    const limit = AbortSignal.timeout(deps.limitMs ?? CRON_LIMIT_MS[CRON_TASKS.mediaEncrypt]);
    const signal = abortSignal === undefined ? limit : AbortSignal.any([limit, abortSignal]);
    await recordCronRun(deps.db, CRON_TASKS.mediaEncrypt, () => runOnce(deps, given, signal));
  };
}
