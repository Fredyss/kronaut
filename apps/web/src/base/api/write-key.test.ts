import { toApiRequestError } from '@kronaut/sdk';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { writeKey } from './write-key.ts';

const key = (headers: { 'Idempotency-Key': string }) => headers['Idempotency-Key'];
const answered = (status: number) => toApiRequestError(undefined, status);

describe('writeKey', () => {
  afterEach(() => vi.useRealTimers());

  it('keeps the key after a lost answer, so the resend replays', () => {
    const write = writeKey();
    const first = key(write.headers('a'));
    write.failed(answered(0));
    expect(key(write.headers('a'))).toBe(first);
  });

  it('keeps the key after a server error', () => {
    const write = writeKey();
    const first = key(write.headers('a'));
    write.failed(answered(503));
    expect(key(write.headers('a'))).toBe(first);
  });

  it('keeps the key when a success arrives without a readable body', () => {
    const write = writeKey();
    const first = key(write.headers('a'));
    write.failed(answered(201));
    expect(key(write.headers('a'))).toBe(first);
  });

  it('drops the key after a refusal, so a resend is a new request', () => {
    const write = writeKey();
    const first = key(write.headers('a'));
    write.failed(answered(422));
    expect(key(write.headers('a'))).not.toBe(first);
  });

  it('drops the key once the write is done', () => {
    const write = writeKey();
    const first = key(write.headers('a'));
    write.done();
    expect(key(write.headers('a'))).not.toBe(first);
  });

  it('gives a changed request a new key', () => {
    const write = writeKey();
    const first = key(write.headers('a'));
    write.failed(answered(0));
    expect(key(write.headers('b'))).not.toBe(first);
  });

  it.each([409, 429, 401])(
    'keeps the key when the resend after a lost answer is refused with %i',
    (status) => {
      const write = writeKey();
      const first = key(write.headers('a'));
      write.failed(answered(0));
      key(write.headers('a'));
      write.failed(answered(status));
      expect(key(write.headers('a'))).toBe(first);
    },
  );

  it('drops a key the server holds for a different request, even after a lost answer', () => {
    const write = writeKey();
    const first = key(write.headers('a'));
    write.failed(answered(0));
    key(write.headers('a'));
    const reused = { error: { code: 'idempotency_key_reused', message: '' } };
    write.failed(toApiRequestError(reused, 409));
    expect(key(write.headers('a'))).not.toBe(first);
  });

  it('starts over on a changed request, and a refusal then drops the new key', () => {
    const write = writeKey();
    const first = key(write.headers('a'));
    write.failed(answered(0));
    const second = key(write.headers('b'));
    expect(second).not.toBe(first);
    write.failed(answered(422));
    expect(key(write.headers('b'))).not.toBe(second);
  });

  describe('retry window', () => {
    const replacing = () => writeKey({ replaces: true });
    const at = (time: string) => vi.setSystemTime(new Date(`2026-12-16T${time}Z`));

    it('replays within ten minutes of the last attempt and starts over after', () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      const write = replacing();
      at('10:00:00');
      const first = key(write.headers('a'));
      write.failed(answered(0));
      at('10:09:00');
      expect(key(write.headers('a'))).toBe(first);
      write.failed(answered(0));
      at('10:18:00');
      expect(key(write.headers('a'))).toBe(first);
      write.failed(answered(0));
      at('10:28:00');
      expect(key(write.headers('a'))).not.toBe(first);
    });

    it('counts the window from when the attempt failed, not when it was sent', () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      const write = replacing();
      at('10:00:00');
      const first = key(write.headers('a'));
      at('10:04:00');
      write.failed(answered(0));
      at('10:13:00');
      expect(key(write.headers('a'))).toBe(first);
    });

    it('keeps the key of a write that does not replace a value for as long as it lives', () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      const write = writeKey();
      at('10:00:00');
      const first = key(write.headers('a'));
      write.failed(answered(0));
      at('12:00:00');
      expect(key(write.headers('a'))).toBe(first);
    });
  });
});
