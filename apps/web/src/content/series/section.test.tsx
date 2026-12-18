// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { keysOver, lost, ok, refreshContract, writeContract } from '../../base/api/testing.tsx';
import { useSeriesAction } from './section.tsx';

const scope = { workspaceId: 'ws_1', seriesId: 'sr_1' };

writeContract(() => useSeriesAction(scope).mutateAsync, {
  kind: 'replace',
  input: 'stop' as const,
});

it('stops again under a new key after a lost stop and a resume', async () => {
  const keys = await keysOver(
    () => useSeriesAction(scope).mutateAsync,
    [
      ['stop', lost],
      ['resume', ok],
      ['stop', ok],
    ],
  );
  expect(new Set(keys).size).toBe(3);
});

refreshContract(() => useSeriesAction(scope).mutateAsync, 'stop' as const, [
  'series',
  'ws_1',
  'sr_1',
]);
