import { expect, it } from 'vitest';
import { channelOnNetwork } from './channel-label.ts';

it.each([
  ['Ada', ['Ada'], 'Ada (Threads)'],
  ['Threads', ['Threads'], 'Threads'],
  ['Threads and Ada', ['Threads', 'Ada'], 'Threads and Ada (Threads)'],
  ['Threads and Threads', ['Threads', 'Threads'], 'Threads and Threads'],
])('labels %s with the network only when a name does not say it', (label, names, expected) => {
  expect(channelOnNetwork(label, 'threads', names)).toBe(expected);
});
