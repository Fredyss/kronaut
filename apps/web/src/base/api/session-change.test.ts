// @vitest-environment happy-dom
import { toApiRequestError } from '@kronaut/sdk';
import { onlineManager } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  codesAre,
  LostAnswer,
  recallChange,
  sessionEnded,
  sessionWorks,
  trackChange,
  wasInterrupted,
} from './session-change.ts';

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
  recallChange();
  onlineManager.setOnline(true);
  vi.useRealTimers();
});

const answer = (status: number) => () => Promise.reject(toApiRequestError(null, status));
const lose = () => trackChange('factor', answer(502)).catch((error: unknown) => error);

describe('a change whose answer is on its way or lost (AUTH-07)', () => {
  it('is remembered from the start, and the session cannot settle it before its answer', async () => {
    const open = Promise.withResolvers<string>();
    const change = trackChange('password', () => open.promise);
    sessionWorks();
    expect(sessionEnded()).toBe('password');
    open.resolve('done');
    expect(await change).toBe('done');
    expect(sessionEnded()).toBeNull();
  });

  it('stays remembered when its answer gets lost, until the session answers', async () => {
    expect(await lose()).toBeInstanceOf(LostAnswer);
    expect(sessionEnded()).toBe('factor');
    sessionWorks();
    expect(sessionEnded()).toBeNull();
  });

  it('counts as lost after a minute without an answer', async () => {
    vi.useFakeTimers();
    const change = trackChange('factor', () => new Promise(() => undefined));
    const outcome = expect(change).rejects.toBeInstanceOf(LostAnswer);
    await vi.advanceTimersByTimeAsync(60_000);
    await outcome;
    expect(sessionEnded()).toBe('factor');
  });

  it.each([
    ['is still suspected when the next one is refused with 401', 401, 'factor'],
    ['is still suspected when the next one comes too often, which says nothing', 429, 'factor'],
    ['is forgotten when the next one is refused otherwise, because the session works', 422, null],
  ])('%s', async (_what, status, left) => {
    await lose();
    await expect(trackChange('password', answer(status))).rejects.toMatchObject({ status });
    expect(sessionEnded()).toBe(left);
  });

  it('is not suspected at all when the server refused it', async () => {
    await expect(trackChange('password', answer(401))).rejects.toMatchObject({ status: 401 });
    expect(sessionEnded()).toBeNull();
  });

  it('is not even sent without a network', async () => {
    onlineManager.setOnline(false);
    const send = vi.fn(answer(502));
    await expect(trackChange('factor', send)).rejects.toMatchObject({ code: 'unavailable' });
    expect(send).not.toHaveBeenCalled();
    expect(sessionEnded()).toBeNull();
  });

  it('is remembered also in a browser that keeps nothing for the tab', async () => {
    vi.stubGlobal('sessionStorage', undefined);
    await lose();
    expect(sessionEnded()).toBe('factor');
  });
});

describe('a change that a reload interrupted (AUTH-07)', () => {
  it('is said once when the session still works, and never again after the sign-in page', async () => {
    await lose();
    recallChange();
    expect(wasInterrupted('factor')).toBe(false);
    sessionWorks();
    expect([wasInterrupted('factor'), wasInterrupted('password')]).toEqual([true, false]);
    expect(sessionEnded()).toBeNull();
    recallChange();
    sessionWorks();
    expect(wasInterrupted('factor')).toBe(false);
    await lose();
    recallChange();
    expect(sessionEnded()).toBe('factor');
    sessionWorks();
    expect(wasInterrupted('factor')).toBe(false);
  });

  it('counts until its codes are saved', () => {
    codesAre('unsaved');
    sessionWorks();
    recallChange();
    sessionWorks();
    expect(wasInterrupted('factor')).toBe(true);
    codesAre('saved');
    recallChange();
    sessionWorks();
    expect(wasInterrupted('factor')).toBe(false);
  });
});
