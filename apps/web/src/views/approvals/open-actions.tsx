import { approvalsWithdraw } from '@kronaut/sdk';
import { Button } from '@kronaut/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useApiClient } from '../../base/api/client.ts';
import { m } from '../../base/locale/i18n.ts';
import { ConsentPanels } from '../../base/providers/tiktok/consent-panels.tsx';
import { m as postText } from '../../i18n/post.ts';
import { PasswordDialog } from '../../records/auth/password-dialog.tsx';
import { postKey } from '../../records/posts/queries.ts';
import {
  type Decision,
  decisionBody,
  jobOf,
  type PostScope,
  useApprovalCall,
  useDecide,
} from './actions.ts';
import { ChangesForm } from './changes-form.tsx';
import { type ConsentSource, useDecideConsent } from './decide-consent.ts';
import { approvalErrorMessage } from './messages.ts';
import type { ApprovalRequest } from './queries.ts';

const SETTLE_MS = 1000;

function ErrorLine({ error }: { readonly error: unknown }) {
  if (error === null) return null;
  return (
    <p role="alert" className="text-destructive text-sm">
      {approvalErrorMessage(error)}
    </p>
  );
}

// The next post opens right under the button that was just pressed, so a second click must not decide it too.
function useSettled(arrived: boolean): boolean {
  const [settled, setSettled] = useState(!arrived);
  useEffect(() => {
    if (settled) return;
    const timer = setTimeout(() => setSettled(true), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [settled]);
  return settled;
}

// An edit voids its request, so content that belongs to another request isn't what this one decides.
function useShown({ workspaceId, postId }: PostScope, { post, request }: ConsentSource): boolean {
  const queryClient = useQueryClient();
  const shown = post.approval?.requestId === request.id;
  useEffect(() => {
    if (!shown) void queryClient.invalidateQueries({ queryKey: postKey(workspaceId, postId) });
  }, [shown, queryClient, workspaceId, postId]);
  return shown;
}

interface ButtonsProps {
  readonly busy: boolean;
  readonly back: boolean;
  readonly approvable: boolean;
  onPick(decision: Decision): void;
}

function DecisionButtons({ busy, back, approvable, onPick }: ButtonsProps) {
  const size = 'h-12 px-4 sm:px-5';
  return (
    <div className="sticky bottom-0 flex gap-2 bg-background pb-6.5 md:pb-3 lg:bg-card lg:pb-5">
      <Button
        type="button"
        variant="secondary"
        className={size}
        disabled={busy}
        onClick={() => onPick('reject')}
      >
        {m.approval_reject()}
      </Button>
      <Button
        type="button"
        variant="secondary"
        className={size}
        disabled={busy}
        autoFocus={back}
        onClick={() => onPick('request_changes')}
      >
        {m.approval_request_changes()}
      </Button>
      <Button
        type="button"
        className={`${size} min-w-0 flex-1`}
        disabled={busy || !approvable}
        onClick={() => onPick('approve')}
      >
        {m.approval_approve()}
      </Button>
    </div>
  );
}

interface DecideActionsProps {
  readonly scope: PostScope;
  readonly source: ConsentSource;
  readonly arrived: boolean;
  onDecided(decision: Decision, request: ApprovalRequest): void;
  saveNote?: ((note: string) => Promise<unknown>) | undefined;
}

export function DecideActions(props: DecideActionsProps) {
  const { scope, source, arrived, onDecided, saveNote } = props;
  const { decide, action, dialog } = useDecide(scope, source.request.id, onDecided);
  const consent = useDecideConsent(scope.workspaceId, source);
  const settled = useSettled(arrived);
  const shown = useShown(scope, source);
  const [asking, setAsking] = useState<'no' | 'yes' | 'back'>('no');
  const busy = action.isPending || dialog !== null || !settled || !shown;
  const pick = (decision: Decision) => {
    if (decision === 'request_changes' && saveNote !== undefined) setAsking('yes');
    else decide(decisionBody(decision, consent.value ?? {}));
  };
  return (
    <>
      <ConsentPanels entries={consent.entries} disabled={busy} />
      {shown ? null : (
        <p role="status" className="text-muted-foreground text-sm">
          {postText.decision_refreshing()}
        </p>
      )}
      {dialog === null ? <ErrorLine error={action.error} /> : null}
      {asking === 'yes' && saveNote !== undefined ? (
        <ChangesForm
          busy={busy}
          saveNote={saveNote}
          onSend={() => decide(decisionBody('request_changes', {}))}
          onClose={() => setAsking('back')}
        />
      ) : (
        <DecisionButtons
          busy={busy}
          back={asking === 'back'}
          approvable={consent.value !== null}
          onPick={pick}
        />
      )}
      {dialog === null ? null : (
        <PasswordDialog
          pending={dialog.pending}
          failed={dialog.failed}
          onConfirm={dialog.confirm}
          onClose={dialog.close}
        />
      )}
    </>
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
    action.mutate(
      jobOf({ path: { workspaceId: scope.workspaceId, requestId } }, (keyed) =>
        approvalsWithdraw({ client, ...keyed }),
      ),
    );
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
