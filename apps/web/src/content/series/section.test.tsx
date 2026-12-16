// @vitest-environment happy-dom
import { seriesStop } from '@kronaut/sdk';
import { writeContract } from '../../base/api/testing.tsx';
import { useSeriesAction } from './section.tsx';

const scope = { workspaceId: 'ws_1', seriesId: 'sr_1' };

writeContract(() => useSeriesAction(scope, seriesStop).mutateAsync, {
  kind: 'replace',
  input: undefined,
});
