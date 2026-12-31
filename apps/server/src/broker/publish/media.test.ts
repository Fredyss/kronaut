import { describe, expect, it } from 'vitest';
import { createMediaRoom, linkFor, MediaChanged } from './media.ts';

const never = new AbortController().signal;
const ORIGIN = 'https://media.example.test';

// Whether the promise is settled once everything that can run has run.
async function isWaiting(promise: Promise<unknown>): Promise<boolean> {
  const waiting = Symbol('waiting');
  const later = new Promise((resolve) => setImmediate(resolve, waiting));
  return (await Promise.race([promise, later])) === waiting;
}

describe('the room for media in memory', () => {
  it('lets runs in while they fit, and the next one once another has ended', async () => {
    const room = createMediaRoom(100);
    const leave = await room.take(60, never);
    await room.take(40, never);
    const third = room.take(50, never);
    expect(await isWaiting(third)).toBe(true);
    leave();
    leave();
    expect(await isWaiting(third)).toBe(false);
    expect(await isWaiting(room.take(20, never))).toBe(true);
  });

  it('keeps the order, so that small files don’t pass a large one for ever', async () => {
    const room = createMediaRoom(100);
    const leave = await room.take(60, never);
    const large = room.take(100, never);
    const small = room.take(10, never);
    expect(await isWaiting(small)).toBe(true);
    leave();
    (await large)();
    expect(await isWaiting(small)).toBe(false);
  });

  it('lets a file that is larger than the room in alone', async () => {
    const room = createMediaRoom(100);
    const leave = await room.take(500, never);
    const next = room.take(1, never);
    expect(await isWaiting(next)).toBe(true);
    leave();
    expect(await isWaiting(next)).toBe(false);
  });

  it('gives the place of a run that ends while it waits to the next one', async () => {
    const room = createMediaRoom(100);
    await room.take(60, never);
    const stop = new AbortController();
    const gone = room.take(100, stop.signal);
    const next = room.take(40, never);
    stop.abort(new Error('stopped'));
    await expect(gone).rejects.toThrow('stopped');
    expect(await isWaiting(next)).toBe(false);
    await expect(room.take(1, stop.signal)).rejects.toThrow('stopped');
  });
});

describe('a signed link', () => {
  it('is used when it leads to the file of the post', () => {
    const link = `${ORIGIN}/m/key-1?exp=1&sig=x`;
    expect(linkFor(ORIGIN, 'key-1', link)).toBe(link);
  });

  it.each([
    ['is no address', 'key-1'],
    ['leads to another host', 'https://evil.example.test/m/key-1'],
    ['leads to another file', `${ORIGIN}/m/key-2`],
    ['climbs to another file', `${ORIGIN}/m/key-1/../key-2`],
    ['carries a login', 'https://user:pass@media.example.test/m/key-1'],
    ['has a fragment', `${ORIGIN}/m/key-1#x`],
    ['is not encrypted', 'http://media.example.test/m/key-1'],
  ])('is refused when it %s', (_, link) => {
    expect(() => linkFor(ORIGIN, 'key-1', link)).toThrow(MediaChanged);
  });
});
