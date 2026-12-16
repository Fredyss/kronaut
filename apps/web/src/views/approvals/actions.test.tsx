// @vitest-environment happy-dom
import { approvalsDecide } from '@kronaut/sdk';
import { useApiClient } from '../../base/api/client.ts';
import { writeContract } from '../../base/api/testing.tsx';
import { jobOf, useApprovalCall } from './actions.ts';

writeContract(
  () => {
    const client = useApiClient();
    const call = useApprovalCall({ workspaceId: 'ws_1', postId: 'p1' });
    return () =>
      call.mutateAsync(
        jobOf(
          {
            path: { workspaceId: 'ws_1', requestId: 'ar_1' },
            body: { decision: 'approve' as const },
          },
          (keyed) => approvalsDecide({ client, ...keyed }),
        ),
      );
  },
  { kind: 'create', input: undefined },
);
