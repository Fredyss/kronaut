// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { refreshContract, writeContract } from '../../base/api/testing.tsx';
import { daysOf, useChangeDays, useConfirmClearing } from './clearing.ts';

const MEDIA = ['media', 'ws_1'];
const POSTS = ['posts', 'ws_1'];
const success = () => Response.json({ clearAfterDays: 30 });
const change = () => useChangeDays('ws_1').mutateAsync;
const OFF = { clearAfterDays: null };
const confirm = () => useConfirmClearing('ws_1').mutateAsync;

writeContract(change, { kind: 'set', input: { clearAfterDays: 30, expectedDays: null }, success });
refreshContract(change, OFF, MEDIA);
refreshContract(change, OFF, POSTS);

writeContract(confirm, { kind: 'set', input: undefined, success });
refreshContract(confirm, undefined, MEDIA);
refreshContract(confirm, undefined, POSTS);

describe('the days a person types', () => {
  it.each([
    ['1', 1],
    [' 30 ', 30],
    ['365', 365],
    ['0', null],
    ['366', null],
    ['', null],
    ['2.5', null],
    ['-3', null],
    ['1e2', null],
  ])('reads %j as %s', (typed, days) => {
    expect(daysOf(typed)).toBe(days);
  });
});
