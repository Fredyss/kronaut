import { Button } from '@kronaut/ui';
import { m as integrationsText } from '../../../i18n/integrations.ts';
import { PasswordDialog } from '../../../records/auth/password-dialog.tsx';
import { useReauthenticate } from '../../../records/auth/reauthenticate.ts';
import { type PausedItem, useConfirmPaused } from './writes.ts';

interface ConfirmButtonProps {
  readonly workspaceId: string;
  readonly item: PausedItem;
  readonly name: string;
}

export function ConfirmButton({ workspaceId, item, name }: ConfirmButtonProps) {
  const confirm = useConfirmPaused(workspaceId, item);
  const reauth = useReauthenticate();
  const { failure } = confirm;
  const quiet = failure === null || failure.class === 'step-up' || failure.class === 'reauth';
  return (
    <>
      <Button
        type="button"
        size="sm"
        disabled={confirm.isPending}
        aria-label={integrationsText.integrations_paused_confirm_named({ name })}
        onClick={() => confirm.mutate()}
      >
        {integrationsText.integrations_paused_confirm()}
      </Button>
      {quiet ? null : (
        <p role="alert" className="order-last basis-full text-destructive text-sm">
          {failure.text}
        </p>
      )}
      {failure?.class === 'step-up' ? (
        <PasswordDialog
          pending={reauth.isPending}
          failed={reauth.error !== null}
          onConfirm={(proof) =>
            reauth.mutate(proof, {
              onSuccess: () => {
                reauth.reset();
                confirm.retry();
              },
            })
          }
          onClose={() => {
            confirm.reset();
            reauth.reset();
          }}
        />
      ) : null}
    </>
  );
}
