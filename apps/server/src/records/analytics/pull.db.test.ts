import { decodePublicId, type ProviderError } from '@kronaut/core';
import { startTestDatabase, type TestDatabase } from '@kronaut/db/testing';
import { Temporal } from 'temporal-polyfill';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { askBroker } from '../../base/broker/ask.ts';
import type { BrokerClient } from '../../base/broker/client.ts';
import { insertAccount, owner, SYSTEM, workspaceId } from '../../flow/posts/testing.ts';
import { addReadyExport } from '../../testing/ready-export.ts';
import {
  analyticsBroker,
  analyticsCalls,
  followerCalls,
  followerFailures,
  hoursAfter,
  incomplete,
  lastPublished,
  publishOne,
  pullAt,
  pullOf,
  replies,
  scenario,
  snapshotsOf,
  startAnalytics,
  stopAnalytics,
} from './testing.ts';

const CREDITS: ProviderError = { kind: 'permanent', code: 'credits_depleted' };
const day = Temporal.Instant.from('2027-06-01T10:00:00Z');
let test: TestDatabase;

beforeAll(async () => {
  test = await startTestDatabase();
  await startAnalytics(test);
  scenario.analytics = { pullHours: [24, 168, 696], followersEveryDays: 7, purgeOnMissing: true };
});

afterAll(async () => {
  scenario.analytics = undefined;
  await stopAnalytics();
  await test?.stop();
});

function at(target: { publishedAt: Temporal.Instant }, hours: number) {
  return new Date(target.publishedAt.add({ hours }).epochMilliseconds);
}

describe('a provider pull schedule', () => {
  it('seeds the first pull at its first offset and steps through its own offsets', async () => {
    const target = await publishOne('schedule');
    expect(await pullOf(target)).toEqual({ step: 0, attempts: 0, next_pull_at: at(target, 24) });
    replies.set(target.remoteId, { likes: 1 });
    await pullAt(hoursAfter(target, 6));
    expect(analyticsCalls.has(`fake-schedule ${lastPublished()}`)).toBe(false);
    await pullAt(hoursAfter(target, 24));
    expect(await pullOf(target)).toEqual({ step: 1, attempts: 0, next_pull_at: at(target, 168) });
    await pullAt(hoursAfter(target, 168));
    expect(await pullOf(target)).toEqual({ step: 2, attempts: 0, next_pull_at: at(target, 696) });
    await pullAt(hoursAfter(target, 696));
    expect(await pullOf(target)).toEqual({ step: 2, attempts: 0, next_pull_at: null });
    expect(analyticsCalls.get(`fake-schedule ${lastPublished()}`)).toBe(3);
  });

  it('deletes the snapshots of a post the network reports missing, not on a failed request', async () => {
    const gone = await publishOne('purged');
    const kept = await publishOne('kept');
    replies.set(gone.remoteId, { likes: 3 }).set(kept.remoteId, { likes: 2 });
    await pullAt(hoursAfter(gone, 24));
    expect(await snapshotsOf(gone)).toHaveLength(1);
    const holding = await addReadyExport(owner, workspaceId);
    replies.set(gone.remoteId, { kind: 'permanent', code: 'not_found' });
    await pullAt(hoursAfter(gone, 168));
    expect(await pullOf(gone)).toMatchObject({ step: 1, next_pull_at: null });
    expect(await snapshotsOf(gone)).toEqual([]);
    expect(await holding.ended()).toBe(true);
    const later = await addReadyExport(owner, workspaceId);
    scenario.thrown = { kind: 'permanent', code: 'not_found' };
    try {
      await pullAt(hoursAfter(kept, 696));
    } finally {
      scenario.thrown = null;
    }
    expect(await pullOf(kept)).toMatchObject({ step: 2, next_pull_at: null });
    expect(await snapshotsOf(kept)).toHaveLength(1);
    expect(await later.ended()).toBe(false);
  });

  it('keeps the numbers of a read that lacks a part and tries the last step again for it', async () => {
    const target = await publishOne('partial');
    replies.set(target.remoteId, { likes: 1 });
    await pullAt(hoursAfter(target, 168));
    expect(await pullOf(target)).toMatchObject({ step: 2, attempts: 0 });
    replies.set(target.remoteId, { likes: 9 });
    incomplete.add(target.remoteId);
    await pullAt(hoursAfter(target, 696));
    expect(await pullOf(target)).toEqual({ step: 2, attempts: 1, next_pull_at: at(target, 696) });
    expect(await snapshotsOf(target)).toMatchObject([{ value: '1' }, { value: '9' }]);
    replies.set(target.remoteId, { likes: 9, watch_ms: 60_000 });
    incomplete.delete(target.remoteId);
    await pullAt(hoursAfter(target, 697));
    expect(await pullOf(target)).toEqual({ step: 2, attempts: 0, next_pull_at: null });
    expect(await snapshotsOf(target)).toHaveLength(3);
  });

  it('stops after three reads that lack a part', async () => {
    const target = await publishOne('never-whole');
    replies.set(target.remoteId, { views: 5 });
    incomplete.add(target.remoteId);
    for (const hours of [168, 169, 170]) await pullAt(hoursAfter(target, hours));
    expect(analyticsCalls.get(`fake-never-whole ${lastPublished()}`)).toBe(3);
    expect(await pullOf(target)).toEqual({ step: 2, attempts: 0, next_pull_at: at(target, 696) });
    expect(await snapshotsOf(target)).toMatchObject([{ metric: 'views', value: '5' }]);
  });

  it('spent credits pause the channel for a day, follower read included, and keep its pulls', async () => {
    const target = await publishOne('broke');
    const account = `fake-broke ${lastPublished()}`;
    scenario.thrown = CREDITS;
    try {
      await pullAt(hoursAfter(target, 24));
    } finally {
      scenario.thrown = null;
    }
    const resumed = hoursAfter(target, 24).add({ hours: 24 });
    expect(await pullOf(target)).toEqual({
      step: 0,
      attempts: 0,
      next_pull_at: new Date(resumed.epochMilliseconds),
    });
    expect(followerCalls.get(account) ?? 0).toBe(0);
  });
});

describe('a provider follower cadence', () => {
  it('reads the follower count once every 7 days', async () => {
    await insertAccount('weekly');
    const calls = () => followerCalls.get('fake-weekly') ?? 0;
    await pullAt(day);
    await pullAt(day.add({ hours: 6 * 24 }));
    expect(calls()).toBe(1);
    await pullAt(day.add({ hours: 7 * 24 }));
    expect(calls()).toBe(2);
  });

  it('retries a follower read a day after the credits ran out', async () => {
    await insertAccount('spent');
    const calls = () => followerCalls.get('fake-spent') ?? 0;
    followerFailures.set('fake-spent', CREDITS);
    await pullAt(day);
    await pullAt(day.add({ hours: 1 }));
    expect(calls()).toBe(1);
    followerFailures.delete('fake-spent');
    await pullAt(day.add({ hours: 24 }));
    expect(calls()).toBe(2);
  });
});

describe('numbers through the broker', () => {
  it('reads nothing while the broker is down and leaves the pull due', async () => {
    const target = await publishOne('down');
    replies.set(target.remoteId, { likes: 4 });
    const before = await pullOf(target);
    const down: BrokerClient = { call: async () => ({ kind: 'not_started' }) };
    expect(await pullAt(hoursAfter(target, 24), { broker: down })).toBe('{"broker":"down"}');
    expect(await pullOf(target)).toEqual(before);
    await pullAt(hoursAfter(target, 24));
    expect(await snapshotsOf(target)).toMatchObject([{ metric: 'likes', value: '4' }]);
  });

  it('reads no post of another channel or workspace the app names', async () => {
    const mine = await publishOne('mine');
    const other = await publishOne('other');
    replies.set(mine.remoteId, { likes: 1 }).set(other.remoteId, { likes: 2 });
    const broker = analyticsBroker(hoursAfter(mine, 1));
    const ask = (named: string, accountId: string) =>
      askBroker(broker, 'analytics.post', {
        workspaceId: named,
        accountId: decodePublicId('socialAccount', accountId) ?? '',
        destinationIds: [mine.destinationId, other.destinationId],
      });
    expect(await ask(workspaceId, mine.channel)).toMatchObject({
      kind: 'read',
      posts: [{ destinationId: mine.destinationId, read: { metrics: { likes: 1 } } }],
    });
    expect(await ask(crypto.randomUUID(), mine.channel)).toEqual({ kind: 'skipped' });
  });

  it('waits while the app is switched off, and reads the followers once it is back', async () => {
    await insertAccount('app-off');
    const calls = () => followerCalls.get('fake-app-off') ?? 0;
    const later = day.add({ hours: 60 * 24 });
    const setApps = (from: string, to: string) =>
      owner.withActor(SYSTEM, (trx) =>
        trx.updateTable('provider_apps').set({ status: to }).where('status', '=', from).execute(),
      );
    await setApps('active', 'disabled');
    try {
      await pullAt(later);
    } finally {
      await setApps('disabled', 'active');
    }
    expect(calls()).toBe(0);
    await pullAt(later.add({ hours: 2 }));
    expect(calls()).toBe(1);
  });
});
