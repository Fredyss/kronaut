// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useSetBrand } from './channel-brand.tsx';

writeContract(() => useSetBrand('ws_1', 'ch_1').mutateAsync, {
  kind: 'replace',
  input: 'br_1',
});
