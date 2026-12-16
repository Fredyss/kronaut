// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useRemoveOverride } from './brand-overrides.tsx';

writeContract(() => useRemoveOverride('ws_1').mutateAsync, {
  kind: 'delete',
  input: 'br_1',
});
