import { pino } from 'pino';
import { Temporal } from 'temporal-polyfill';
import { describe, expect, it, vi } from 'vitest';
import { HttpError } from '../errors.ts';
import { createKeyLookup, type KeyCaller, type KeyLookup } from './refused-keys.ts';

const START = Temporal.Instant.from('2026-12-29T08:00:00Z');
const LIMIT = 3;
const logger = pino({ level: 'silent' });

const refused = async (): Promise<string | null> => null;
const accepted = async (): Promise<string | null> => 'grant';

function from(clientIp: string | null, afterSeconds = 0): KeyCaller {
  return { clientIp, now: START.add({ seconds: afterSeconds }), logger };
}

function lookup(maxAddresses = 100): KeyLookup {
  return createKeyLookup({ perMinute: LIMIT, maxAddresses });
}

async function exhaust(keys: KeyLookup, ip: string): Promise<void> {
  for (let i = 0; i < LIMIT; i++) expect(await keys(from(ip), refused)).toBeNull();
}

describe('refused keys per address (RL-04)', () => {
  it('stops looking keys up once the address has used its budget', async () => {
    const keys = lookup();
    await exhaust(keys, '203.0.113.1');
    const look = vi.fn(accepted);
    const answer = await keys(from('203.0.113.1'), look);
    expect(answer).toBeInstanceOf(HttpError);
    expect(answer).toMatchObject({ code: 'rate_limited', retryAfterSeconds: 20 });
    expect(look).not.toHaveBeenCalled();
    expect(await keys(from('203.0.113.2'), accepted)).toBe('grant');
  });

  it('refills over time and never above the limit', async () => {
    const keys = lookup();
    await exhaust(keys, '203.0.113.1');
    expect(await keys(from('203.0.113.1', 19), refused)).toBeInstanceOf(HttpError);
    expect(await keys(from('203.0.113.1', 20), refused)).toBeNull();
    expect(await keys(from('203.0.113.1', 20), refused)).toBeInstanceOf(HttpError);
    for (let i = 0; i < LIMIT; i++)
      expect(await keys(from('203.0.113.1', 9999), refused)).toBeNull();
    expect(await keys(from('203.0.113.1', 9999), refused)).toBeInstanceOf(HttpError);
  });

  it('does not refill when the clock goes back', async () => {
    const keys = lookup();
    await exhaust(keys, '203.0.113.1');
    expect(await keys(from('203.0.113.1', -600), refused)).toBeInstanceOf(HttpError);
    expect(await keys(from('203.0.113.1'), refused)).toBeInstanceOf(HttpError);
  });

  it('never counts an accepted key', async () => {
    const keys = lookup();
    for (let i = 0; i < LIMIT * 3; i++) {
      expect(await keys(from('203.0.113.1'), accepted)).toBe('grant');
    }
    await exhaust(keys, '203.0.113.1');
  });

  it('never counts a lookup that failed', async () => {
    const keys = lookup();
    const broken = async (): Promise<string | null> => {
      throw new Error('database down');
    };
    for (let i = 0; i < LIMIT * 3; i++) {
      await expect(keys(from('203.0.113.1'), broken)).rejects.toThrow('database down');
    }
    await exhaust(keys, '203.0.113.1');
  });

  it('counts parallel guesses one by one', async () => {
    const keys = lookup();
    const look = vi.fn(refused);
    await Promise.all(Array.from({ length: 20 }, () => keys(from('203.0.113.1'), look)));
    expect(look).toHaveBeenCalledTimes(LIMIT);
  });

  it('holds a place for a good key while its lookup runs', async () => {
    const keys = lookup();
    const pending = Promise.withResolvers<string | null>();
    const held = Array.from({ length: LIMIT }, () =>
      keys(from('203.0.113.1'), () => pending.promise),
    );
    expect(await keys(from('203.0.113.1'), accepted)).toBeInstanceOf(HttpError);
    pending.resolve('grant');
    expect(await Promise.all(held)).toEqual(['grant', 'grant', 'grant']);
    expect(await keys(from('203.0.113.1'), accepted)).toBe('grant');
  });

  it('warns once a minute for an address, without naming it', async () => {
    const keys = lookup();
    const warn = vi.spyOn(logger, 'warn');
    await exhaust(keys, '203.0.113.1');
    expect(warn).not.toHaveBeenCalled();
    for (const second of [0, 5, 20, 21, 59]) await keys(from('203.0.113.1', second), refused);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(warn.mock.calls)).not.toContain('203.0.113.1');
    for (let i = 0; i <= LIMIT; i++) await keys(from('203.0.113.1', 90), refused);
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('counts IPv6 by /64', async () => {
    const keys = lookup();
    await exhaust(keys, '2001:db8:1:2::1');
    expect(await keys(from('2001:db8:1:2:ffff::9'), refused)).toBeInstanceOf(HttpError);
    expect(await keys(from('2001:db8:1:3::1'), refused)).toBeNull();
  });

  it('sets no limit without a client address', async () => {
    const keys = lookup();
    for (let i = 0; i < LIMIT * 3; i++) expect(await keys(from(null), refused)).toBeNull();
  });

  it('forgets the address that was quiet longest when it holds too many', async () => {
    const keys = lookup(2);
    await exhaust(keys, '203.0.113.1');
    await exhaust(keys, '203.0.113.2');
    await exhaust(keys, '203.0.113.3');
    expect(await keys(from('203.0.113.3'), refused)).toBeInstanceOf(HttpError);
    expect(await keys(from('203.0.113.2'), refused)).toBeInstanceOf(HttpError);
    expect(await keys(from('203.0.113.1'), refused)).toBeNull();
  });
});
