// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useCreateBrand, useUpdateBrand } from './writes.ts';

writeContract(() => useCreateBrand('ws_1', () => undefined).mutateAsync, {
  kind: 'create',
  input: 'Acme',
});
writeContract(() => useUpdateBrand('ws_1', 'br_1').mutateAsync, {
  kind: 'replace',
  input: { name: 'Acme' },
});
