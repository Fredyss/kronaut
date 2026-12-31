import { randomBytes } from 'node:crypto';
import { mkdtemp, rm, truncate } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createLocalStore } from '@kronaut/media';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { requireRoom } from './disk-room.ts';

const GIB = 1024 ** 3;
const NEW = `${'ab'.repeat(32)}.jpg`;
const DAMAGED = `${'cd'.repeat(32)}.jpg`;
const OTHER = `${'ef'.repeat(32)}.jpg`;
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
  it('keeps at most 1 GiB free', async () => {
    const big = createLocalStore(needs().mediaDir);
    await big.putUnchecked(NEW, randomBytes(500));
    await truncate(join(needs().mediaDir, NEW.slice(0, 2), NEW), 3 * GIB);
    const needed = 1000 + LIST_BYTES + 4 * GIB;
    await expect(requireRoom(needs(), async () => needed - 1)).rejects.toThrow('not enough free');
    await requireRoom(needs(), async () => needed);
  });

  it('counts the dump, the list in both places, the new files and as much again', async () => {
    await createLocalStore(needs().mediaDir).putUnchecked(NEW, randomBytes(500));
    const needed = 1000 + LIST_BYTES + 500 + 500;
    await expect(requireRoom(needs(), async () => needed - 1)).rejects.toThrow('not enough free');
    await requireRoom(needs(), async () => needed);
  });

  it('asks again before a copy it did not count, and leaves room for the others and a reserve for all', async () => {
    await createLocalStore(needs().mediaDir).putUnchecked(NEW, randomBytes(500));
    const archive = 1000 + LIST_BYTES;
    let free = archive + 500 + 500;
    const hasRoom = await requireRoom(needs(), async () => free);
    free = archive + 500 + 300 + 800 - 1;
    expect(await hasRoom(DAMAGED, 300)).toBe(false);
    free += 1;
    expect(await hasRoom(DAMAGED, 300)).toBe(true);
    expect(await hasRoom(NEW, 500)).toBe(true);
    free = archive + 300 + 1100 - 1;
    expect(await hasRoom(OTHER, 300)).toBe(false);
    free += 1;
    expect(await hasRoom(OTHER, 300)).toBe(true);
  });
});
