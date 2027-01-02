import { createApiClient } from '@kronaut/sdk';
import { describe, expect, it } from 'vitest';
import type { Keyed } from '../../../base/api/idempotency.ts';
import { keyedWrite, openSession } from './save-session.ts';

const session = () => openSession(createApiClient(), 'ws_1');
const record = (keys: string[]) => async (keyed: Keyed) => keys.push(keyed.key);
const fail = (keys: string[]) => async (keyed: Keyed) => {
  keys.push(keyed.key);
  throw new Error('lost');
};

describe('keyedWrite', () => {
  it('replays a failed write under the same key', async () => {
    const s = session();
    const keys: string[] = [];
    await expect(keyedWrite(s, { slot: 'update', fingerprint: 'a' }, fail(keys))).rejects.toThrow(
      'lost',
    );
    await keyedWrite(s, { slot: 'update', fingerprint: 'a' }, record(keys));
    expect(keys[1]).toBe(keys[0]);
  });

  it('gives a changed request a new key', async () => {
    const s = session();
    const keys: string[] = [];
    await expect(keyedWrite(s, { slot: 'tags', fingerprint: 'a' }, fail(keys))).rejects.toThrow(
      'lost',
    );
    await keyedWrite(s, { slot: 'tags', fingerprint: 'b' }, record(keys));
    expect(keys[1]).not.toBe(keys[0]);
  });

  it('clears the key once the write succeeds', async () => {
    const s = session();
    const keys: string[] = [];
    await keyedWrite(s, { slot: 'schedule', fingerprint: 'a' }, record(keys));
    expect(s.keys.schedule).toBeNull();
    await keyedWrite(s, { slot: 'schedule', fingerprint: 'a' }, record(keys));
    expect(keys[1]).not.toBe(keys[0]);
  });

  it('keeps each write in its own slot', async () => {
    const s = session();
    const keys: string[] = [];
    await expect(
      keyedWrite(s, { slot: 'unschedule', fingerprint: 'a' }, fail(keys)),
    ).rejects.toThrow('lost');
    await keyedWrite(s, { slot: 'tags', fingerprint: 'a' }, record(keys));
    expect(keys[1]).not.toBe(keys[0]);
    expect(s.keys.unschedule?.key).toBe(keys[0]);
  });
});
