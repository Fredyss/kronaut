import { expect, it } from 'vitest';
import { endAfterTry } from './ends.ts';

it.each([
  ['right_ended', 'video_gone', 'video_gone'],
  ['right_ended', 'not_allowed', 'not_allowed'],
  ['right_ended', 'file_changed', 'right_ended'],
  ['workspace_closed', 'file_changed', 'workspace_closed'],
  ['person', 'video_gone', 'person'],
  ['post_deleted', 'picture_refused', 'post_deleted'],
  ['right_ended', null, 'right_ended'],
  [null, 'file_changed', 'file_changed'],
  [null, null, null],
] as const)('asked to end as %s, a try that found %s ends as %s', (asked, answered, end) => {
  expect(endAfterTry(asked, answered)).toBe(end);
});
