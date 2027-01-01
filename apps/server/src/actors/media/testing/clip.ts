import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { encodePublicId } from '@kronaut/core';
import { storageKey } from '@kronaut/media';
import { asUser, type MediaDb } from './db.ts';

export const DURATION_MS = 4000;

export async function makeClip(): Promise<Buffer> {
  const dir = await mkdtemp(join(tmpdir(), 'kronaut-stills-'));
  const path = join(dir, 'clip.mp4');
  const source = `testsrc2=size=180x320:rate=30:duration=${DURATION_MS / 1000}`;
  const made = spawnSync('ffmpeg', ['-f', 'lavfi', '-i', source, '-pix_fmt', 'yuv420p', path]);
  if (made.status !== 0) throw new Error(made.stderr.toString());
  const file = await readFile(path);
  await rm(dir, { recursive: true, force: true });
  return file;
}

// Bytes after the end of an MP4 change nothing in it, so each test has a video of its own.
export async function addVideo(
  media: MediaDb,
  file: Buffer,
  { aiGenerated = false, broken = false } = {},
): Promise<string> {
  const { workspaceId } = media.a;
  const bytes = broken ? Buffer.from(randomUUID()) : Buffer.concat([file, freeBox()]);
  const sha256 = createHash('sha256').update(bytes).digest();
  const key = storageKey(workspaceId, sha256);
  await media.store.put(key, bytes, sha256);
  const { id } = await media.db.withTenant(workspaceId, asUser(media.a), (trx) =>
    trx
      .insertInto('media_assets')
      .values({
        workspace_id: workspaceId,
        kind: 'video',
        state: 'ready',
        storage_key: key,
        sha256,
        mime: 'video/mp4',
        bytes: bytes.byteLength,
        width: 180,
        height: 320,
        duration_ms: DURATION_MS,
        original_name: 'Harbour walk.mov',
        ai_generated: aiGenerated,
      })
      .returning('id')
      .executeTakeFirstOrThrow(),
  );
  return encodePublicId('media', id);
}

function freeBox(): Buffer {
  const box = Buffer.concat([Buffer.alloc(4), Buffer.from('free'), Buffer.from(randomUUID())]);
  box.writeUInt32BE(box.byteLength, 0);
  return box;
}
