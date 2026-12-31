// @vitest-environment happy-dom
import { toApiRequestError } from '@kronaut/sdk';
import { onlineManager } from '@tanstack/react-query';
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { codesAre, trackChange, useInterrupted } from '../ui/track-change.ts';
import { LostAnswer } from './lost-answer.ts';
import {
  forgetChanges,
  recallChanges,
  sessionEnded,
  sessionWorks,
  settlesAt,
} from './session-change.ts';

const LIMIT_MS = 60_000;

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  sessionStorage.clear();
  recallChanges();
  onlineManager.setOnline(true);
  vi.useRealTimers();
});

const interrupted = (change: 'factor' | 'password') =>
  renderHook(() => useInterrupted(change)).result.current;
const answer = (status: number) => () => Promise.reject(toApiRequestError(null, status));
const lose = (change: 'factor' | 'password' = 'factor') =>
  trackChange(change, answer(502)).catch((error: unknown) => error);
const worksNow = () => sessionWorks(Date.now());
const worksLater = () => {
  vi.setSystemTime(Date.now() + LIMIT_MS);
  worksNow();
};

describe('a change whose answer is on its way or lost (AUTH-07)', () => {
  it('is remembered from the start, and the session cannot settle it before its answer', async () => {
    const open = Promise.withResolvers<string>();
    const change = trackChange('password', () => open.promise);
    worksLater();
    expect(sessionEnded()).toEqual(['password']);
    open.resolve('done');
    expect(await change).toBe('done');
    expect(sessionEnded()).toEqual([]);
  });

  it('counts as lost after a minute without an answer', async () => {
    const change = trackChange('factor', () => new Promise(() => undefined));
    const outcome = expect(change).rejects.toBeInstanceOf(LostAnswer);
    await vi.advanceTimersByTimeAsync(LIMIT_MS);
    await outcome;
    expect(sessionEnded()).toEqual(['factor']);
  });

  it('is settled only by a session that was asked a minute after it was sent', async () => {
    const sentAt = Date.now();
    expect(await lose()).toBeInstanceOf(LostAnswer);
    sessionWorks(sentAt + LIMIT_MS - 1);
    expect(settlesAt()).toBe(sentAt + LIMIT_MS);
    sessionWorks(sentAt + LIMIT_MS);
    expect(settlesAt()).toBeUndefined();
    expect(sessionEnded()).toEqual([]);
  });

  it.each([
    ['is still suspected when it is refused with 401 the next time', 401],
    ['is still suspected when it comes too often the next time', 429],
    ['is still suspected when it is refused otherwise within the minute', 422],
  ])('%s', async (_what, status) => {
    await lose('password');
    const before = settlesAt();
    vi.setSystemTime(Date.now() + 1000);
    await expect(trackChange('password', answer(status))).rejects.toMatchObject({ status });
    expect(settlesAt()).toBe(before);
    expect(sessionEnded()).toEqual(['password']);
  });

  it.each([
    ['refused with 401, which says nothing', 401, ['factor']],
    ['sent too often, which says nothing', 429, ['factor']],
    ['refused otherwise, because the session works', 422, []],
  ])('after a minute, when the other change is %s', async (_what, status, left) => {
    await lose('factor');
    vi.setSystemTime(Date.now() + LIMIT_MS);
    await expect(trackChange('password', answer(status))).rejects.toMatchObject({ status });
    expect(sessionEnded()).toEqual(left);
  });

  it('is not suspected at all when the server refused it', async () => {
    await expect(trackChange('password', answer(401))).rejects.toMatchObject({ status: 401 });
    expect(sessionEnded()).toEqual([]);
  });

  it('is not even sent without a network', async () => {
    onlineManager.setOnline(false);
    const send = vi.fn(answer(502));
    await expect(trackChange('factor', send)).rejects.toMatchObject({ code: 'unavailable' });
    expect(send).not.toHaveBeenCalled();
    expect(sessionEnded()).toEqual([]);
  });

  it('is remembered also in a browser that keeps nothing for the tab', async () => {
    vi.stubGlobal('sessionStorage', undefined);
    await lose();
    expect(sessionEnded()).toEqual(['factor']);
  });
});

const BOTH = ['factor', 'password'];
const STARTS = {
  'a lost password': () => lose('password'),
  'a lost second factor': () => lose('factor'),
  'unsaved codes': async () => codesAre('unsaved'),
  'unsaved codes, then a lost password': async () => {
    codesAre('unsaved');
    await lose('password');
  },
  'a lost password, then unsaved codes': async () => {
    await lose('password');
    codesAre('unsaved');
  },
  'both lost': async () => {
    await lose('password');
    await lose('factor');
  },
};
const LOADED = {
  no: () => undefined,
  once: recallChanges,
  twice: () => {
    recallChanges();
    worksNow();
    recallChanges();
  },
};
// What the pages say once the session works, then what the sign-in page says when the session ends: at once, after it
// still worked within the minute, the same once the person has left the page that said it, and after it worked later.
const CASES: readonly (readonly [
  keyof typeof STARTS,
  readonly (keyof typeof LOADED)[],
  { said: string[]; atOnce: string[]; early: string[]; left: string[]; late: string[] },
])[] = [
  [
    'a lost password',
    ['no'],
    { said: [], atOnce: ['password'], early: ['password'], left: ['password'], late: [] },
  ],
  [
    'a lost password',
    ['once', 'twice'],
    { said: ['password'], atOnce: ['password'], early: ['password'], left: ['password'], late: [] },
  ],
  [
    'a lost second factor',
    ['no'],
    { said: [], atOnce: ['factor'], early: ['factor'], left: ['factor'], late: [] },
  ],
  [
    'a lost second factor',
    ['once', 'twice'],
    { said: ['factor'], atOnce: ['factor'], early: ['factor'], left: ['factor'], late: [] },
  ],
  // The codes hold the page until they are saved, so only a reload lets the session end first.
  [
    'unsaved codes',
    ['once', 'twice'],
    { said: ['factor'], atOnce: ['factor'], early: [], left: [], late: [] },
  ],
  [
    'unsaved codes, then a lost password',
    ['once', 'twice'],
    { said: BOTH, atOnce: BOTH, early: BOTH, left: ['password'], late: [] },
  ],
  [
    'a lost password, then unsaved codes',
    ['once', 'twice'],
    { said: BOTH, atOnce: BOTH, early: BOTH, left: ['password'], late: [] },
  ],
  ['both lost', ['no'], { said: [], atOnce: BOTH, early: BOTH, left: BOTH, late: [] }],
  ['both lost', ['once', 'twice'], { said: BOTH, atOnce: BOTH, early: BOTH, left: BOTH, late: [] }],
];
const saidOn = () => BOTH.filter((change) => interrupted(change as 'factor' | 'password'));

describe.each(
  CASES.flatMap(([start, loads, outcome]) =>
    loads.map((loaded) => ({ start, loaded, ...outcome })),
  ),
)('$start, page loaded again: $loaded (AUTH-07)', ({ start, loaded, said, ...ended }) => {
  beforeEach(async () => {
    await STARTS[start]();
    LOADED[loaded]();
  });

  it('is said by the pages while the session works', () => {
    worksNow();
    expect(saidOn()).toEqual(said);
  });

  it('is said by the pages also when the session works later', () => {
    worksLater();
    expect(saidOn()).toEqual(said);
  });

  it('is said by the sign-in page when the session ends', () => {
    expect(sessionEnded()).toEqual(ended.atOnce);
  });

  it('is said by the sign-in page when the session ends after it still worked', () => {
    worksNow();
    expect(sessionEnded()).toEqual(ended.early);
  });

  it('is not the reason once the session worked after the minute', () => {
    worksLater();
    expect(settlesAt()).toBeUndefined();
    expect(sessionEnded()).toEqual(ended.late);
  });

  it('is nothing to the next person after a session that ended later', () => {
    worksLater();
    sessionEnded();
    recallChanges();
    worksNow();
    expect(saidOn()).toEqual([]);
  });

  it('is said nowhere else after the sign-in page', () => {
    sessionEnded();
    worksNow();
    expect([saidOn(), sessionEnded()]).toEqual([[], []]);
    recallChanges();
    worksNow();
    expect([saidOn(), sessionEnded()]).toEqual([[], []]);
  });

  it('is said by the sign-in page again when that asks once more', () => {
    const first = sessionEnded();
    expect(sessionEnded()).toEqual(first);
  });

  it('is nothing to the next person after signing out', () => {
    worksNow();
    forgetChanges();
    recallChanges();
    worksNow();
    expect([saidOn(), sessionEnded()]).toEqual([[], []]);
  });

  it('is said once: only a change that may still be made counts after that', () => {
    worksNow();
    saidOn();
    cleanup();
    expect(saidOn()).toEqual([]);
    expect(sessionEnded()).toEqual(ended.left);
  });
});

describe('unsaved codes on the screen (AUTH-07)', () => {
  it('hide nothing of a lost password, and stay when it settles', async () => {
    await STARTS['unsaved codes, then a lost password']();
    worksLater();
    expect(sessionEnded()).toEqual(['factor']);
  });

  it('are settled when they are saved, and a lost password is not', async () => {
    await STARTS['unsaved codes, then a lost password']();
    codesAre('saved');
    expect(sessionEnded()).toEqual(['password']);
  });

  it.each([
    ['that is done', () => Promise.resolve(null)],
    ['that is refused', answer(422)],
  ])('stay in memory after a password %s', async (_what, send) => {
    codesAre('unsaved');
    await trackChange('password', send).catch(() => undefined);
    recallChanges();
    worksNow();
    expect(saidOn()).toEqual(['factor']);
  });
});
