import { approvalsWithdraw } from '@kronaut/sdk';
import { Button } from '@kronaut/ui';
import { useApiClient } from '../../base/api/client.ts';
import { m } from '../../base/locale/i18n.ts';
import { ConsentPanels } from '../../base/providers/tiktok/consent-panels.tsx';
import { PasswordDialog } from '../../records/auth/password-dialog.tsx';
import {
  type Decision,
  decisionBody,
  type PostScope,
  useApprovalCall,
  useDecide,
} from './actions.ts';
import { type ConsentSource, useDecideConsent } from './decide-consent.ts';
import { approvalErrorMessage } from './messages.ts';

const DECISIONS: readonly [Decision, () => string][] = [
  ['approve', () => m.approval_approve()],
  ['reject', () => m.approval_reject()],
  ['request_changes', () => m.approval_request_changes()],
];

function ErrorLine({ error }: { readonly error: unknown }) {
  if (error === null) return null;
  return (
    <p role="alert" className="text-destructive text-sm">
      {approvalErrorMessage(error)}
    </p>
  );
}

export function DecideActions({
  scope,
  source,
}: {
  readonly scope: PostScope;
  readonly source: ConsentSource;
}) {
  const { decide, action, dialog } = useDecide(scope, source.request.id);
  const consent = useDecideConsent(scope.workspaceId, source);
  const busy = action.isPending || dialog !== null;
  return (
    <div className="flex flex-col gap-2">
      <ConsentPanels entries={consent.entries} disabled={busy} />
      <div className="flex flex-wrap gap-2">
        {DECISIONS.map(([decision, label], index) => (
          <Button
            key={decision}
            size="sm"
            variant={index === 0 ? 'default' : 'outline'}
            disabled={busy || (decision === 'approve' && consent.value === null)}
            onClick={() => decide(decisionBody(decision, consent.value ?? {}))}
          >
            {label()}
          </Button>
        ))}
      </div>
      {dialog === null ? <ErrorLine error={action.error} /> : null}
      {dialog === null ? null : (
        <PasswordDialog
          pending={dialog.pending}
          error={dialog.error}
          onConfirm={dialog.confirm}
          onClose={dialog.close}
        />
      )}
    </div>
  );
}

export function WithdrawAction({
  scope,
  requestId,
}: {
  readonly scope: PostScope;
  readonly requestId: string;
}) {
  const client = useApiClient();
  const action = useApprovalCall(scope);
  const withdraw = () =>
    action.mutate({
      fingerprint: JSON.stringify({ requestId, withdraw: true }),
      call: (headers) =>
        approvalsWithdraw({
          client,
          path: { workspaceId: scope.workspaceId, requestId },
          headers,
        }),
    });
  return (
    <div className="flex flex-col gap-2">
      <div>
        <Button size="sm" variant="outline" disabled={action.isPending} onClick={withdraw}>
          {m.approval_withdraw()}
        </Button>
      </div>
      <ErrorLine error={action.error} />
    </div>
  );
}
