import { describe, expect, it } from 'vitest';
import { nextWaiting } from './next.ts';

const order = ['a', 'b', 'c'];

describe('nextWaiting', () => {
  it.each([
    ['the one after it', { after: ['a', 'c'], current: 'b', done: ['b'] }, 'c'],
    ['from the top after the last one', { after: ['a', 'b'], current: 'c', done: ['c'] }, 'a'],
    ['past one that stopped waiting', { after: ['a'], current: 'b', done: ['b'] }, 'a'],
    ['a post that arrived meanwhile', { after: ['new'], current: 'b', done: ['b'] }, 'new'],
    ['nothing when none is left', { after: [], current: 'b', done: ['b'] }, null],
  ])('opens %s', (_, input, next) => {
    expect(nextWaiting({ before: order, ...input })).toBe(next);
  });

  it('skips a post this person already voted on, though it still waits for others', () => {
    const after = ['a', 'b', 'c'];
    expect(nextWaiting({ before: order, after, current: 'b', done: ['c', 'b'] })).toBe('a');
    expect(nextWaiting({ before: order, after, current: 'a', done: ['b', 'c', 'a'] })).toBeNull();
  });

  it('starts from the top when the open post was never in the list', () => {
    expect(nextWaiting({ before: order, after: order, current: 'x', done: ['x'] })).toBe('a');
  });
});
