import { toApiRequestError } from '@kronaut/sdk';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type WriteKey, writeKey } from './write-key.ts';

function sent(write: WriteKey, body: string): string {
  let key = '';
  void write.send({ path: {}, body }, async ({ headers }) => {
    key = headers['Idempotency-Key'];
  });
  return key;
}
const answered = (status: number) => toApiRequestError(undefined, status);

describe('writeKey', () => {
  afterEach(() => vi.useRealTimers());

  it('keeps the key after a lost answer, so the resend replays', () => {
    const write = writeKey('create');
    const first = sent(write, 'a');
    write.failed(answered(0));
    expect(sent(write, 'a')).toBe(first);
  });

  it('keeps the key after a server error', () => {
    const write = writeKey('create');
    const first = sent(write, 'a');
    write.failed(answered(503));
    expect(sent(write, 'a')).toBe(first);
  });

  it('keeps the key when a success arrives without a readable body', () => {
    const write = writeKey('create');
    const first = sent(write, 'a');
    write.failed(answered(201));
    expect(sent(write, 'a')).toBe(first);
  });

  it('drops the key after a refusal, so a resend is a new request', () => {
    const write = writeKey('create');
    const first = sent(write, 'a');
    write.failed(answered(422));
    expect(sent(write, 'a')).not.toBe(first);
  });

  it('stays unsettled when the resend of a lost answer is refused', () => {
    const write = writeKey('create');
    const first = sent(write, 'a');
    write.failed(answered(0));
    sent(write, 'a');
    write.failed(answered(409));
    expect(write.unsettled()).toBe(true);
    expect(sent(write, 'a')).toBe(first);
  });

  it('is settled after a refused first attempt', () => {
    const write = writeKey('create');
    sent(write, 'a');
    write.failed(answered(409));
    expect(write.unsettled()).toBe(false);
  });

  it('drops the key once the write is done', () => {
    const write = writeKey('create');
    const first = sent(write, 'a');
    write.done();
    expect(sent(write, 'a')).not.toBe(first);
  });

  it('gives a changed request a new key', () => {
    const write = writeKey('create');
    const first = sent(write, 'a');
    write.failed(answered(0));
    expect(sent(write, 'b')).not.toBe(first);
  });

  it('takes the fingerprint from the request, whatever the order of its fields', async () => {
    const write = writeKey('create');
    const keyOf = (request: { path: object; body?: unknown }) =>
      write.send(request, async ({ headers }) => headers['Idempotency-Key']);
    const first = await keyOf({ path: { a: '1', b: '2' }, body: { x: 1, y: [2, { p: 1, q: 2 }] } });
    write.failed(answered(0));
    const reordered = { path: { b: '2', a: '1' }, body: { y: [2, { q: 2, p: 1 }], x: 1 } };
    expect(await keyOf(reordered)).toBe(first);
    write.failed(answered(0));
    expect(await keyOf({ path: { a: '1', b: '3' }, body: reordered.body })).not.toBe(first);
  });

  it('gives a request with a changed query a new key', async () => {
    const write = writeKey('create');
    const keyOf = (query: object) =>
      write.send({ path: {}, body: 'a', query }, async ({ headers }) => headers['Idempotency-Key']);
    const first = await keyOf({ page: 1 });
    write.failed(answered(0));
    expect(await keyOf({ page: 1 })).toBe(first);
    write.failed(answered(0));
    expect(await keyOf({ page: 2 })).not.toBe(first);
  });

  it('gives another operation on the same path a new key, and never sends the operation', async () => {
    const write = writeKey('replace');
    const sentFields: string[][] = [];
    const keyOf = (operation: string) =>
      write.send({ operation, path: {} }, async (keyed) => {
        sentFields.push(Object.keys(keyed));
        return keyed.headers['Idempotency-Key'];
      });
    const first = await keyOf('add');
    write.failed(answered(0));
    expect(await keyOf('add')).toBe(first);
    write.failed(answered(0));
    expect(await keyOf('remove')).not.toBe(first);
    expect(sentFields.flat()).not.toContain('operation');
  });

  it.each([409, 429, 401])(
    'keeps the key when the resend after a lost answer is refused with %i',
    (status) => {
      const write = writeKey('create');
      const first = sent(write, 'a');
      write.failed(answered(0));
      sent(write, 'a');
      write.failed(answered(status));
      expect(sent(write, 'a')).toBe(first);
    },
  );

  it('drops a key the server holds for a different request, even after a lost answer', () => {
    const write = writeKey('create');
    const first = sent(write, 'a');
    write.failed(answered(0));
    sent(write, 'a');
    const reused = { error: { code: 'idempotency_key_reused', message: '' } };
    write.failed(toApiRequestError(reused, 409));
    expect(sent(write, 'a')).not.toBe(first);
  });

  it('starts over on a changed request, and a refusal then drops the new key', () => {
    const write = writeKey('create');
    const first = sent(write, 'a');
    write.failed(answered(0));
    const second = sent(write, 'b');
    expect(second).not.toBe(first);
    write.failed(answered(422));
    expect(sent(write, 'b')).not.toBe(second);
  });

  describe('retry window', () => {
    const repeatable = () => writeKey('replace');
    const at = (time: string) => vi.setSystemTime(new Date(`2026-12-16T${time}Z`));

    it('replays within ten minutes of the last attempt and starts over after', () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      const write = repeatable();
      at('10:00:00');
      const first = sent(write, 'a');
      write.failed(answered(0));
      at('10:09:00');
      expect(sent(write, 'a')).toBe(first);
      write.failed(answered(0));
      at('10:18:00');
      expect(sent(write, 'a')).toBe(first);
      write.failed(answered(0));
      at('10:28:00');
      expect(sent(write, 'a')).not.toBe(first);
    });

    it('counts the window from when the attempt failed, not when it was sent', () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      const write = repeatable();
      at('10:00:00');
      const first = sent(write, 'a');
      at('10:04:00');
      write.failed(answered(0));
      at('10:13:00');
      expect(sent(write, 'a')).toBe(first);
    });

    it('keeps the key of a write that is not repeatable for as long as it lives', () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      const write = writeKey('create');
      at('10:00:00');
      const first = sent(write, 'a');
      write.failed(answered(0));
      at('12:00:00');
      expect(sent(write, 'a')).toBe(first);
    });
  });
});
