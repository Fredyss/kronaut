// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useSetSignature } from './channel-signature.tsx';

writeContract(() => useSetSignature('ws_1', 'ch_1').mutateAsync, {
  kind: 'replace',
  input: 'st_1',
});
