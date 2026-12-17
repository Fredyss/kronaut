// @vitest-environment happy-dom
import { writeContract } from '../../base/api/testing.tsx';
import { useSavePolicy } from './policy-form.tsx';

const values = {
  mode: 'required',
  requiredApprovals: 2,
  allowSelfApproval: false,
  rescheduleToleranceMin: 0,
} as const;

writeContract(() => useSavePolicy({ workspaceId: 'ws_1', version: 1 }).mutateAsync, {
  kind: 'create',
  input: values,
});
writeContract(
  () => useSavePolicy({ workspaceId: 'ws_1', brandId: 'br_1', version: 1 }).mutateAsync,
  { kind: 'create', input: values },
);
