// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useSetShortenLinks } from './channel-switch.tsx';

writeContract(() => useSetShortenLinks('ws_1', 'ch_1').mutateAsync, {
  kind: 'replace',
  input: true,
});
