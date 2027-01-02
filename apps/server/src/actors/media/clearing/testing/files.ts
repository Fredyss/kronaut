import { createStaging } from '@kronaut/media';
import { TEST_SEALING } from '@kronaut/media/testing';
import { sql } from 'kysely';
import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { db, store, workspaceId } from '../../../../flow/posts/testing.ts';
import { lookAtFiles } from '../../check/look.ts';
import { finishPutBack } from '../../video/process-finish.ts';
import { query, type Video } from '../testing.ts';

// The same file comes in once more, as a converted upload or an import by link ends.
export async function uploadAgain({ key }: Pick<Video, 'key'>) {
  const [upload] = await query(sql<{ id: string }>`
    insert into media_assets (workspace_id, kind, state, storage_key)
    values (${workspaceId}, 'video', 'processing', encode(sha256(gen_random_uuid()::text::bytea), 'hex'))
    returning id`);
  return await finishPutBack({ db, store }, { workspaceId, id: upload?.id ?? '' }, key);
}

// The look at all stored files, as it would go in some days.
export function look(inDays = 0) {
  const now = () => Temporal.Now.instant().add({ hours: inDays * 24 });
  const logger = pino({ level: 'silent' });
  const deps = { db, store, staging: createStaging('/nonexistent', TEST_SEALING), logger, now };
  return lookAtFiles(deps, 'start', new AbortController().signal);
}
