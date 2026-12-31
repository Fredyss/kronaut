import { randomBytes } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLocalStore } from '@kronaut/media';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { requireRoom } from './disk-room.ts';

const GIB = 1024 ** 3;
const NEW = `${'ab'.repeat(32)}.jpg`;
const DAMAGED = `${'cd'.repeat(32)}.jpg`;
const LIST_BYTES = 2 * 400;

let work: string;

beforeEach(async () => {
  work = await mkdtemp(join(tmpdir(), 'kronaut-room-'));
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

const needs = () => ({
  ...{ backupDir: work, mediaDir: join(work, 'media') },
  ...{ last: new Map(), dumpBytes: 1000 },
});

describe('requireRoom', () => {
  it('counts the dump, the list in both places, the new files and the reserve', async () => {
    await createLocalStore(needs().mediaDir).putUnchecked(NEW, randomBytes(500));
    const needed = 1000 + LIST_BYTES + 500 + GIB;
    await expect(requireRoom(needs(), async () => needed - 1)).rejects.toThrow('not enough free');
    await requireRoom(needs(), async () => needed);
  });

  it('asks again before a copy it did not count, and leaves room for the others', async () => {
    await createLocalStore(needs().mediaDir).putUnchecked(NEW, randomBytes(500));
    let free = 1000 + LIST_BYTES + 500 + GIB;
    const hasRoom = await requireRoom(needs(), async () => free);
    expect(await hasRoom(DAMAGED, 300)).toBe(false);
    free += 300;
    expect(await hasRoom(DAMAGED, 300)).toBe(true);
    expect(await hasRoom(NEW, 500)).toBe(true);
    free -= 500;
    expect(await hasRoom(DAMAGED, 300)).toBe(true);
    expect(await hasRoom(DAMAGED, 301)).toBe(false);
  });
});
